#!/usr/bin/env python3
"""Auto v2 Beat charts (chart.motif v2) for catalog songs that only have the motif-v1 auto chart.

Follows data/hand-charts/README.md "v2 rules" (the 23 hand v2 Beats charts are the reference):
  * keeps every motif-v1 note (motif cells, hooks, solos, drops stay exactly as mapped; same buttons on every return)
  * no warm-up ramp: full density from the first audible hit (t >= 2.0)
  * where the drums drop out, the lead (sung melody from song.notes, else the pitched lead/bass events in chart.ev)
    is pitch-followed on the D-pad as HOLDS (Up rising, Down falling, Left same, Right jump >= 5 semitones)
  * at most one D-pad direction sounding at a time (so never Up+Down / Left+Right, and no new diagonals);
    no D-pad taps; no new two-face-button chords
  * sounding gaps < 2 s on Hard/Normal and < 3 s on Easy; true silence (instrumental + vocal RMS) is exempt and
    written to `silence`
  * density: Easy ~1.2x v1, Normal ~1.4x v1, Hard ~1.9x v1, all capped; Hard >= Normal >= Easy
  * remote / touch input (face taps only) also keeps < 3 s sounding gaps, so phones never see long blanks
Reads song.json + instrumental.mp3 + vocals.mp3 (decoded in memory, nothing written but the chart JSON).
No paid APIs, no network, no stems on disk.

  python tools/beats-v2-auto.py --songs DIR --out data/v2-auto [ids ...]   (never writes song.json)
"""
import argparse, json, sys, time
from pathlib import Path
import numpy as np, librosa

SR, HOP = 11025, 256
X, O, SQ, TRI, UP, DN, LF, RT, L2, R2 = range(10)
DPAD = (UP, DN, LF, RT)
FACE = (X, O, SQ, TRI)
START, TAIL = 2.0, 0.5
GAP = {'easy': 3.0, 'normal': 2.0, 'hard': 2.0}           # validator limits
FILL = {'easy': 2.4, 'normal': 1.55, 'hard': 1.4}          # fill target (margin under the limit)
MINGAP = {'easy': 0.24, 'normal': 0.13, 'hard': 0.085}     # new note vs any other note onset
RATIO = {'easy': 1.2, 'normal': 1.4, 'hard': 1.9}
CAP_NPS = {'easy': 1.75, 'normal': 2.8, 'hard': 5.2}
MIN_NPS = {'easy': 1.0, 'normal': 1.7, 'hard': 3.0}
HOLD_MIN, HOLD_MAX = 0.28, 2.0
VERSION = 'auto-v2.2'


def silence_windows(yi, yv, dur):
    ri = librosa.feature.rms(y=yi, frame_length=1024, hop_length=HOP)[0]
    rv = librosa.feature.rms(y=yv, frame_length=1024, hop_length=HOP)[0] if yv is not None else np.zeros_like(ri)
    n = min(len(ri), len(rv)); r = np.sqrt(ri[:n] ** 2 + rv[:n] ** 2)
    ref = np.percentile(r, 99) + 1e-9
    db = 20 * np.log10(r / ref + 1e-9)
    quiet = (db < -40) | (r < 0.0025)          # true silence / near-digital silence only
    t = librosa.frames_to_time(np.arange(n), sr=SR, hop_length=HOP)
    out, i = [], 0
    while i < n:
        if quiet[i]:
            j = i
            while j < n and quiet[j]: j += 1
            t0, t1 = float(t[i]), float(t[j - 1]) + HOP / SR
            if t1 - t0 >= 0.35: out.append([round(t0, 2), round(min(t1, dur), 2)])
            i = j
        else: i += 1
    merged = []
    for a, b in out:
        if merged and a - merged[-1][1] < 0.12: merged[-1][1] = b
        else: merged.append([a, b])
    return merged, t, db


def onsets(y):
    env = librosa.onset.onset_strength(y=y, sr=SR, hop_length=HOP)
    fr = librosa.onset.onset_detect(onset_envelope=env, sr=SR, hop_length=HOP, backtrack=False)
    if not len(fr): return []
    st = env[fr] / (np.percentile(env[fr], 95) + 1e-9)
    return [(float(librosa.frames_to_time(f, sr=SR, hop_length=HOP)), float(min(s, 1.5))) for f, s in zip(fr, st)]


def grid_lane(bt, t):
    if not len(bt): return X
    k = int(np.clip(np.searchsorted(bt, t, side='right') - 1, 0, len(bt) - 2)); L = bt[k + 1] - bt[k]
    f = (t - bt[k]) / L if L > 0 else 0
    if 0.25 < f < 0.75: return SQ
    kk = k + (1 if f >= 0.75 else 0)
    return X if kk % 2 == 0 else O


def direction(prev_midi, midi):
    if prev_midi is None or midi is None: return LF
    d = midi - prev_midi
    if abs(d) >= 5: return RT
    if d > 0: return UP
    if d < 0: return DN
    return LF


class Chart:
    def __init__(self, notes, mingap):
        self.n = [list(e) for e in notes]; self.mingap = mingap; self._sort()

    def _sort(self):
        self.n.sort(key=lambda e: (e[0], e[1])); self.t = np.array([e[0] for e in self.n]) if self.n else np.zeros(0)

    def near(self, t, w):
        if not len(self.t): return False
        i = np.searchsorted(self.t, t)
        for j in (i - 1, i):
            if 0 <= j < len(self.t) and abs(self.t[j] - t) < w: return True
        return False

    def dpad_busy(self, t0, t1):
        for e in self.n:
            if e[1] in DPAD:
                a, b = e[0], e[0] + e[2]
                if a < t1 + 0.05 and t0 < b + 0.05: return True
        return False

    def closest(self, t):
        if not len(self.t): return None
        i = int(np.clip(np.searchsorted(self.t, t), 0, len(self.t) - 1))
        js = [j for j in (i - 1, i) if 0 <= j < len(self.t)]
        return min(js, key=lambda j: abs(self.t[j] - t))

    def can_add(self, t, lane, dur, gap=None):
        g = self.mingap if gap is None else gap
        if lane in DPAD:
            if dur < HOLD_MIN: return False
            if self.dpad_busy(t, t + dur): return False
            j = self.closest(t)
            if j is not None and abs(self.t[j] - t) < g:
                # a D-pad hold may start together with one face / trigger tap (left + right hand chord)
                e = self.n[j]
                if e[1] in DPAD or abs(e[0] - t) > 0.06: return False
                same = [x for x in self.n if abs(x[0] - e[0]) < 1e-6]
                if len(same) > 1: return False
                k = [x for x in self.n if 0 < abs(x[0] - e[0]) < g]
                if k: return False
                return ('snap', e[0])
            return True
        if self.near(t, g): return False
        return True

    def try_add(self, t, lane, dur, idx=-1, gap=None):
        r = self.can_add(t, lane, dur, gap)
        if not r: return False
        if isinstance(r, tuple): t = r[1]
        self.add(t, lane, dur, idx); return True

    def add(self, t, lane, dur, idx=-1):
        self.n.append([round(float(t), 3), int(lane), round(float(dur), 3), idx]); self._sort()

    def gaps(self, start, end, silent, face_only=False):
        ts = sorted(e[0] for e in self.n if start <= e[0] <= end and (not face_only or (e[1] in FACE and not e[2])))
        pts = [start] + ts + [end]; out = []
        for a, b in zip(pts[:-1], pts[1:]):
            for s0, s1 in sounding(a, b, silent): out.append((s0, s1))
        return out


def sounding(t0, t1, silent):
    segs, cur = [], t0
    for s0, s1 in silent:
        if s1 <= cur or s0 >= t1: continue
        if s0 > cur: segs.append((cur, s0))
        cur = max(cur, s1)
    if t1 > cur: segs.append((cur, t1))
    return segs


def build(song, yi, yv):
    dur = float(song['duration']); m = song['chart']['motif']; ev = song['chart'].get('ev') or []
    end = dur - TAIL
    bt = np.asarray((song.get('beats') or {}).get('t') or [], float)
    silent, ft, db = silence_windows(yi, yv, dur)
    ons = onsets(yi + (yv if yv is not None else 0))
    # pitched lead candidates: sung melody first, then pitched lead/bass events from chart.ev
    voc = [(float(n['t']), float(n.get('d') or 0), n.get('midi')) for n in (song.get('notes') or []) if n.get('midi')]
    lead = [(float(e[0]), float(e[2] or 0), e[5] or None) for e in ev if e[1] in (4, 5, 6, 7) and (e[5] or 0) > 0]
    drums = [e for e in ev if e[1] in (0, 1, 2, 3, 9)]
    dtimes = np.array(sorted(e[0] for e in drums)) if drums else np.zeros(0)

    def snap(t, sub, tol=0.06):
        if len(bt) < 2: return t
        k = int(np.clip(np.searchsorted(bt, t, side='right') - 1, 0, len(bt) - 2)); L = bt[k + 1] - bt[k]
        q = round((t - bt[k]) / L * sub) / sub; tt = float(bt[k] + q * L)
        return round(tt, 3) if abs(tt - t) <= tol else None

    def drums_out(t, w=1.2):
        if not len(dtimes): return True
        i = np.searchsorted(dtimes, t)
        return not any(0 <= j < len(dtimes) and abs(dtimes[j] - t) < w for j in (i - 1, i))

    def holds_from(seq, min_d):
        out, prev = [], None
        for k, (t, d, midi) in enumerate(seq):
            nxt = seq[k + 1][0] if k + 1 < len(seq) else t + d
            hd = min(max(d, 0), nxt - t - 0.06, HOLD_MAX)
            if d >= min_d and hd >= HOLD_MIN:
                out.append((t, direction(prev, midi), round(hd, 3)))
            prev = midi
        return out

    vocal_holds = holds_from(voc, 0.3)
    lead_holds = holds_from(sorted(lead), 0.3)
    res = {}
    for diff in ('easy', 'normal', 'hard'):
        v1 = [e for e in m['diff'][diff]]
        C = Chart(v1, MINGAP[diff])
        n1 = len(v1)
        target = int(min(max(n1 * RATIO[diff], MIN_NPS[diff] * dur), CAP_NPS[diff] * dur))
        if diff == 'hard': target = max(target, int(len(res['normal']) * 1.25))
        if diff == 'normal': target = max(target, int(len(res['easy']) * 1.3))
        cand = []   # (score, t, lane, dur)
        for e in drums:
            t, lane, st, lvl, gl = e[0], e[1], e[3], e[4], e[6]
            if t < START or t > end: continue
            if diff == 'easy' and (gl > 0 or lane == SQ): continue
            if diff == 'normal' and gl > 1: continue
            if diff == 'hard' and gl > 2 and st < 0.8: continue
            cand.append((1.0 + st - 0.25 * gl, t, lane, 0.0))
        for t, lane, hd in vocal_holds + lead_holds:
            if t < START or t > end: continue
            if diff == 'easy' and hd < 0.45: continue
            bonus = 0.9 if drums_out(t) else 0.0
            cand.append(((1.4 if diff == 'easy' else 2.1) + bonus + 0.3 * min(hd, 1.0), t, lane, hd))
        if diff != 'easy':
            for t, s in ons:
                t = snap(t, 4 if diff == 'hard' else 2)   # audio onsets land on the song's 16th (Hard) / 8th (Normal) grid
                if t is not None and START <= t <= end: cand.append((0.3 + 0.4 * s, t, grid_lane(bt, t) if diff == 'hard' or grid_lane(bt, t) != SQ else X, 0.0))
        # 1) close every sounding gap above the fill target (no ramp: this also fills intros after the first hit)
        def fill_gaps(limit, face_only=False):
            for _ in range(400):
                gs = [g for g in C.gaps(START, end, silent, face_only) if g[1] - g[0] > limit]
                if not gs: return True
                changed = False
                for g0, g1 in gs:
                    mid = (g0 + g1) / 2
                    pool = sorted((c for c in cand if g0 + 0.1 < c[1] < g1 - 0.1 and (not face_only or (c[2] in FACE and not c[3]))),
                                  key=lambda c: (abs(c[1] - mid) / max(g1 - g0, 1e-3)) - 0.15 * c[0])
                    ok = False
                    for sc, t, lane, hd in pool:
                        if lane in FACE + (L2, R2) or hd == 0:
                            lane = lane if not face_only or lane in FACE else X
                        if C.try_add(t, lane, hd):
                            ok = True; break
                    if not ok:   # beat grid / plain time fallback: an on-beat X (or O) tap
                        if len(bt) >= 2:   # nearest beats (then 8ths) inside the gap, closest to its middle first
                            inside = [float(b) for b in bt if g0 + 0.1 < b < g1 - 0.1]
                            inside += [float((a + b) / 2) for a, b in zip(bt[:-1], bt[1:]) if g0 + 0.1 < (a + b) / 2 < g1 - 0.1]
                            slots = sorted(inside, key=lambda x: abs(x - mid)) or [mid]
                        else: slots = [mid]
                        for tt in slots:
                            if C.can_add(tt, X, 0, gap=0.08):
                                gl_ = grid_lane(bt, tt); C.add(tt, X if (gl_ == SQ and diff == 'easy') else gl_, 0); ok = True; break
                    changed |= ok
                if not changed: return False
            return False
        fill_gaps(FILL[diff])
        fill_gaps(2.6, face_only=True)
        # 2) density up to target, best candidates first, spread across the song
        cand.sort(key=lambda c: -c[0])
        occ = [(float(a), float(b)) for mo in (m.get('motifs') or []) for a, b in (mo.get('occ') or [])]
        for sc, t, lane, hd in cand:
            if len(C.n) >= target: break
            if any(a <= t <= b for a, b in occ) and not (diff == 'hard' and hd == 0 and sc >= 1.0):
                continue   # inside a motif only Hard adds, and only real drum hits (they repeat with the music)
            C.try_add(t, lane, hd)
        # 3) final safety: drop D-pad taps, overlapping D-pad holds, too-close same-lane notes
        out, last_lane, dp_end = [], {}, -1.0
        for e in sorted(C.n, key=lambda e: (e[0], e[1])):
            t, lane, hd = e[0], e[1], e[2]
            if lane in DPAD:
                if hd < 0.2: continue
                if t < dp_end + 0.02:
                    if e[3] >= 0 and hd: pass   # keep motif-v1 holds, they were valid in v1
                    else: continue
                dp_end = max(dp_end, t + hd)
            if lane in last_lane and t - last_lane[lane] < 0.07 and t != last_lane[lane]: continue
            last_lane[lane] = t + (hd or 0); out.append([round(t, 3), lane, round(hd, 3), int(e[3])])
        # 4) post-safety gap check: the safety pass may drop a note; refill any gap with plain grid taps
        C2 = Chart(out, MINGAP[diff])
        for _ in range(200):
            gs = [g for g in C2.gaps(START, end, silent) if g[1] - g[0] > GAP[diff] - 0.25]
            if not gs: break
            for g0, g1 in gs:
                mid = (g0 + g1) / 2
                slots = sorted([float(b) for b in bt if g0 + 0.1 < b < g1 - 0.1], key=lambda x: abs(x - mid)) + [mid, mid - 0.3, mid + 0.3]
                for tt in slots:
                    if C2.can_add(tt, X, 0, gap=0.08): C2.add(tt, grid_lane(bt, tt) if diff != 'easy' else X, 0); break
        out = [e for e in C2.n]
        res[diff] = out
    counts = {d: len(res[d]) for d in res}
    return {
        'v': 2, 'src': None, 'locked': True, 'kind': 'auto-v2', 'gen': VERSION, 'phase': m.get('phase'), 'ramp': None,
        'sections': m.get('sections'), 'motifs': m.get('motifs'), 'cols': m.get('cols'),
        'diff': res, 'silence': silent, 'counts': counts,
        'v1counts': {d: len(m['diff'][d]) for d in ('easy', 'normal', 'hard')},
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--songs', required=True); ap.add_argument('--out', required=True)
    ap.add_argument('--skip-existing', action='store_true'); ap.add_argument('ids', nargs='*')
    a = ap.parse_args(); out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    fails = 0
    for sid in a.ids:
        dst = out / (sid + '.json')
        if a.skip_existing and dst.exists(): continue
        t0 = time.time()
        try:
            sd = Path(a.songs) / sid; song = json.loads((sd / 'song.json').read_text())
            if str((song.get('chart') or {}).get('motif', {}).get('src', '')).startswith('hand-'):
                print(f'SKIP {sid} (hand chart)'); continue
            yi, _ = librosa.load(str(sd / 'instrumental.mp3'), sr=SR, mono=True)
            vp = sd / 'vocals.mp3'; yv = librosa.load(str(vp), sr=SR, mono=True)[0] if vp.exists() else None
            if yv is not None:
                n = min(len(yi), len(yv)); yi, yv = yi[:n], yv[:n]
            ch = build(song, yi, yv); ch['src'] = 'auto-' + sid.replace('user-', '') + '-v2'
            dst.write_text(json.dumps(ch, ensure_ascii=False, separators=(',', ':')))
            print(f"OK {sid} v1={ch['v1counts']} v2={ch['counts']} silence={len(ch['silence'])} {time.time() - t0:.1f}s", flush=True)
        except Exception as e:
            fails += 1; print(f'FAIL {sid}: {type(e).__name__}: {e}', flush=True)
    return 1 if fails else 0


if __name__ == '__main__':
    raise SystemExit(main())
