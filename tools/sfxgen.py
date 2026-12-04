#!/usr/bin/env python3
"""sfxgen.py: our own sound pack for Roads of the North, made entirely in code. [OURS]

Nothing is downloaded: every sound is synthesised here from noise, oscillators, envelopes, filters and a small
convolution reverb (numpy + scipy), then encoded to small mono MP3s with ffmpeg. The output is seeded, so running it
again gives the same sounds.

    python3 tools/sfxgen.py              # writes every file into game/ and prints the list + sizes
    python3 tools/sfxgen.py --only rain  # just the names that contain "rain"
    python3 tools/sfxgen.py --wav out/   # also keep the WAVs (for listening while tuning)

What it makes (file names follow game/sound.js):
    amb-bed-<name>.mp3     seamless ambience loops (wind, rain, fire, water, forest, town, cave, realm …)
    amb-<event>-N.mp3      one-shots that replace a procedural ambience event (thunder, owl)
    amb-step-<ground>-N.mp3  footsteps (snow, grass, stone, marsh, hoof)
    sfx-<name>(-N).mp3     effects (spells, crits, block, coins, pick-up, equip, lockpick, chest, door, page, map, stings …)

The game keeps every real recording it already has (hits, clangs, swings, UI clicks, heal, music); this pack only adds
what was missing or was procedural. The list of files the game loads is game/audio.json (this script updates it).
"""
import argparse, json, os, subprocess, sys, tempfile
import numpy as np
from scipy import signal

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME = os.path.join(ROOT, "game")
SR_FX = 44100      # effects: full band, they are short
SR_BED = 32000     # ambience loops: 16 kHz of band is plenty for wind and rain, and keeps the files small
BED_KBPS = 48
FX_KBPS = 64
BED_RMS_DB = -21.0   # every loop sits at the same loudness; the game sets how loud each one plays
FX_PEAK_DB = -1.5    # effects peak here; the game's FILE_VOL table trims each one
FX_PEAK = {"spell-shock": -5.0, "spell-frost": -3.0, "death-shatter": -3.0, "lockpick-break": -3.0}   # very bright ones overshoot after MP3

rng = np.random.default_rng(1)


def seed(name):
    """a fresh generator per sound, so changing one sound never changes another"""
    global rng
    h = 2166136261
    for c in name.encode():
        h = ((h ^ c) * 16777619) & 0xFFFFFFFF
    rng = np.random.default_rng(h)


# ---------------------------------------------------------------- building blocks
def t_axis(dur, sr):
    return np.arange(int(dur * sr)) / sr


def white(n):
    return rng.standard_normal(n)


def pink(n):
    # Voss-McCartney-ish via filtering white noise (Paul Kellet's economy filter)
    w = white(n)
    b = [0.049922035, -0.095993537, 0.050612699, -0.004408786]
    a = [1, -2.494956002, 2.017265875, -0.522189400]
    p = signal.lfilter(b, a, w)
    return p / (np.std(p) + 1e-9)


def brown(n):
    b = np.cumsum(white(n))
    b = signal.sosfilt(signal.butter(1, 20, "highpass", fs=1000, output="sos"), b)  # remove drift (fs-relative)
    return b / (np.std(b) + 1e-9)


def sos(kind, freq, sr, order=2):
    nyq = sr / 2 * 0.98
    if isinstance(freq, (list, tuple)):
        freq = [max(10, min(nyq, f)) for f in freq]
    else:
        freq = max(10, min(nyq, freq))
    return signal.butter(order, freq, kind, fs=sr, output="sos")


def filt(x, kind, freq, sr, order=2):
    return signal.sosfilt(sos(kind, freq, sr, order), x)


def bp(x, lo, hi, sr, order=2):
    return filt(x, "bandpass", [lo, hi], sr, order)


def reson(x, f, q, sr):
    """a narrow resonant band (peaking 2-pole)"""
    b, a = signal.iirpeak(min(f, sr / 2 * 0.95), q, fs=sr)
    return signal.lfilter(b, a, x)


def smooth_rand(n, sr, rate, lo=0.0, hi=1.0):
    """a slow random curve (rate ~ changes per second) between lo and hi"""
    k = max(4, int(n / sr * rate) + 4)
    pts = rng.random(k)
    xs = np.linspace(0, n, k)
    c = np.interp(np.arange(n), xs, pts)
    c = filt(c, "lowpass", max(0.05, rate), sr, 1)
    c = (c - c.min()) / (c.max() - c.min() + 1e-9)
    return lo + (hi - lo) * c


def env_exp(n, sr, a, r):
    """attack a seconds (linear), then exponential decay with time constant r"""
    t = np.arange(n) / sr
    e = np.where(t < a, t / max(a, 1e-6), np.exp(-(t - a) / max(r, 1e-6)))
    return e


def env_adsr(n, sr, a, h, r):
    t = np.arange(n) / sr
    e = np.ones(n)
    e[t < a] = t[t < a] / max(a, 1e-6)
    tail = t > a + h
    e[tail] = np.exp(-(t[tail] - a - h) / max(r, 1e-6))
    return e


def place(buf, snd, at, gain=1.0):
    """add snd into buf starting at sample at (wraps around: loops stay seamless)"""
    n = len(buf)
    at = int(at) % n
    m = len(snd)
    end = at + m
    if end <= n:
        buf[at:end] += snd * gain
    else:
        k = n - at
        buf[at:] += snd[:k] * gain
        rest = snd[k:]
        while len(rest):
            j = min(n, len(rest))
            buf[:j] += rest[:j] * gain
            rest = rest[j:]


def tone(f, dur, sr, kind="sine", glide=1.0, phase=0.0):
    n = int(dur * sr)
    fr = f * np.power(glide, np.linspace(0, 1, n)) if glide != 1.0 else np.full(n, float(f))
    ph = 2 * np.pi * np.cumsum(fr) / sr + phase
    if kind == "sine":
        return np.sin(ph)
    if kind == "tri":
        return 2 / np.pi * np.arcsin(np.sin(ph))
    if kind == "saw":
        return 2 * ((ph / (2 * np.pi)) % 1.0) - 1
    if kind == "square":
        return np.sign(np.sin(ph))
    raise ValueError(kind)


def modal(freqs, amps, decays, dur, sr, strike=0.002):
    """a struck object: decaying partials (metal, glass, wood) plus a tiny noise strike"""
    n = int(dur * sr)
    t = np.arange(n) / sr
    out = np.zeros(n)
    for f, a, d in zip(freqs, amps, decays):
        if f >= sr / 2 * 0.95:
            continue
        out += a * np.sin(2 * np.pi * f * t + rng.random() * 6.28) * np.exp(-t / d)
    k = int(strike * sr) + 1
    out[:k] += white(k) * np.linspace(1, 0, k) * 0.5 * max(amps)
    return out


def impulse_response(sr, dur, decay, bright=4000, pre=0.0):
    """a soft room: exponentially decaying noise, darkened over time"""
    n = int(dur * sr)
    t = np.arange(n) / sr
    ir = white(n) * np.exp(-t / decay)
    lo = filt(ir, "lowpass", bright * 0.35, sr)
    hi = filt(ir, "lowpass", bright, sr)
    mix = np.exp(-t / (decay * 0.6))
    ir = hi * mix + lo * (1 - mix)
    if pre > 0:
        ir = np.concatenate([np.zeros(int(pre * sr)), ir])
    ir[0] = 0
    return ir / (np.sqrt(np.sum(ir ** 2)) + 1e-9)


def reverb(x, sr, wet=0.3, dur=1.6, decay=0.45, bright=4500, pre=0.01, loop=False):
    ir = impulse_response(sr, dur, decay, bright, pre)
    if loop:   # circular convolution: the tail of the loop's end rings into its start
        n = len(x)
        m = len(ir)
        L = n + m
        X = np.fft.rfft(np.concatenate([x, np.zeros(m)]), L)
        y = np.fft.irfft(X * np.fft.rfft(ir, L), L)
        w = y[:n].copy()
        tail = y[n:]
        place(w, tail, 0)
    else:
        w = signal.fftconvolve(np.concatenate([x, np.zeros(len(ir))]), ir)[: len(x) + len(ir)]
        x = np.concatenate([x, np.zeros(len(ir))])
    w = w * (np.std(x) / (np.std(w) + 1e-9))
    out = (1 - wet) * x + wet * w
    return out


def trim_tail(x, sr, floor_db=-60):
    lim = np.max(np.abs(x)) * 10 ** (floor_db / 20)
    idx = np.nonzero(np.abs(x) > lim)[0]
    if not len(idx):
        return x
    end = min(len(x), idx[-1] + int(0.02 * sr))
    x = x[:end].copy()
    f = min(len(x), int(0.015 * sr))
    x[-f:] *= np.linspace(1, 0, f)
    return x


def fade(x, sr, fi=0.002, fo=0.01):
    a = min(len(x), int(fi * sr))
    b = min(len(x), int(fo * sr))
    if a:
        x[:a] *= np.linspace(0, 1, a)
    if b:
        x[-b:] *= np.linspace(1, 0, b)
    return x


def make_loop(x, sr, loop_len, xfade=1.5):
    """equal-power crossfade of the overhang onto the start: the end flows straight into the beginning"""
    n = int(loop_len * sr)
    k = int(xfade * sr)
    assert len(x) >= n + k
    out = x[:n].copy()
    th = np.linspace(0, np.pi / 2, k)
    out[:k] = x[:k] * np.sin(th) + x[n:n + k] * np.cos(th)
    return out


def norm_rms(x, db):
    r = np.sqrt(np.mean(x ** 2)) + 1e-12
    y = x * (10 ** (db / 20) / r)
    pk = np.max(np.abs(y))
    if pk > 0.97:   # never clip: soft-limit the rare peaks
        y = np.tanh(y / 0.97 * 1.0) * 0.97 if pk < 2 else y * (0.97 / pk)
    return y


def norm_peak(x, db):
    return x * (10 ** (db / 20) / (np.max(np.abs(x)) + 1e-12))


def soft(x, drive=1.5):
    return np.tanh(x * drive) / np.tanh(drive)


# ---------------------------------------------------------------- little sound pieces used by several sounds
def crackle_burst(sr, size=1.0):
    """one tiny wood pop"""
    d = rng.uniform(0.002, 0.012) * size
    n = int(d * sr) + 8
    s = white(n) * env_exp(n, sr, 0.0003, d / 3)
    f = rng.uniform(1200, 5200)
    return bp(s, f * 0.6, min(f * 1.6, sr / 2.2), sr)


def droplet(sr, f=None, vol=1.0):
    """a water drop: a short upward-gliding sine (the bubble) and a tick"""
    f = f or rng.uniform(900, 2600)
    d = rng.uniform(0.012, 0.04)
    s = tone(f, d, sr, glide=rng.uniform(1.4, 2.4)) * env_exp(int(d * sr), sr, 0.0008, d / 3.5)
    tick = white(40) * np.linspace(1, 0, 40) * 0.3
    s[:40] += bp(tick, 2000, min(9000, sr / 2.3), sr)
    return s * vol


def bird_call(sr):
    """a small songbird phrase: FM-sweep notes, trills or whistles"""
    kind = rng.integers(0, 4)
    out = []
    base = rng.uniform(2600, 4800)
    if kind == 0:   # chirp series
        for i in range(rng.integers(3, 7)):
            d = rng.uniform(0.04, 0.08)
            n = int(d * sr)
            s = tone(base * rng.uniform(0.9, 1.1), d, sr, glide=rng.uniform(1.2, 1.6)) * np.sin(np.linspace(0, np.pi, n)) ** 2
            out.append(s)
            out.append(np.zeros(int(rng.uniform(0.04, 0.09) * sr)))
    elif kind == 1:  # trill
        d = rng.uniform(0.4, 0.9)
        n = int(d * sr)
        t = np.arange(n) / sr
        fm = base * (1 + 0.08 * np.sin(2 * np.pi * rng.uniform(18, 28) * t))
        s = np.sin(2 * np.pi * np.cumsum(fm) / sr) * np.sin(np.linspace(0, np.pi, n)) ** 0.7
        s *= 0.6 + 0.4 * (np.sin(2 * np.pi * rng.uniform(18, 28) * t) > 0)
        out.append(s)
    elif kind == 2:  # two-note whistle (down)
        for f in (base * 0.8, base * 0.62):
            d = rng.uniform(0.15, 0.28)
            n = int(d * sr)
            out.append(tone(f, d, sr, glide=rng.uniform(0.94, 1.03)) * np.sin(np.linspace(0, np.pi, n)) ** 1.5)
            out.append(np.zeros(int(0.06 * sr)))
    else:  # warble
        d = rng.uniform(0.25, 0.5)
        n = int(d * sr)
        t = np.arange(n) / sr
        fm = base * (1 + 0.15 * np.sin(2 * np.pi * rng.uniform(6, 11) * t) + 0.25 * t / d)
        out.append(np.sin(2 * np.pi * np.cumsum(fm) / sr) * np.sin(np.linspace(0, np.pi, n)))
    s = np.concatenate(out)
    s += 0.15 * np.sin(2 * np.pi * 2 * np.cumsum(np.full(len(s), base)) / sr) * np.abs(s)   # a touch of harmonic
    return s


def cricket(sr, f=None, pulses=3):
    f = f or rng.uniform(4200, 5200)
    parts = []
    for i in range(pulses):
        d = 0.012
        n = int(d * sr)
        parts.append(tone(f, d, sr) * np.sin(np.linspace(0, np.pi, n)))
        parts.append(np.zeros(int(0.018 * sr)))
    return np.concatenate(parts)


def owl_hoot(sr):
    out = []
    for i, (f, d, gap) in enumerate([(410, 0.22, 0.35), (395, 0.12, 0.12), (390, 0.12, 0.1), (385, 0.4, 0)]):
        n = int(d * sr)
        s = tone(f, d, sr, glide=0.93) + 0.25 * tone(f * 2, d, sr, glide=0.93)
        s += 0.08 * filt(white(n), "lowpass", 900, sr)
        s *= np.sin(np.linspace(0, np.pi, n)) ** 0.8
        out.append(s)
        out.append(np.zeros(int(gap * sr)))
    s = filt(np.concatenate(out), "lowpass", 1400, sr)
    return s


def voice_babble(n, sr, voices=16, base=(95, 230), bright=2600, rate=(3.0, 5.5)):
    """crowd murmur: many speech-like voices (pulse source, moving formants, syllable rhythm), no words"""
    out = np.zeros(n)
    t = np.arange(n) / sr
    for v in range(voices):
        f0 = rng.uniform(*base)
        pitch = f0 * (1 + 0.12 * smooth_rand(n, sr, 3, -1, 1))
        ph = np.cumsum(pitch) / sr
        src = (2 * (ph % 1.0) - 1)  # saw: buzzy vocal source
        src = filt(src, "lowpass", 3000, sr)
        f1 = smooth_rand(n, sr, rng.uniform(*rate), 300, 850)
        f2 = smooth_rand(n, sr, rng.uniform(*rate), 900, 2200)
        # moving formants approximated by blending fixed bands by the formant curves
        y = np.zeros(n)
        for c in (350, 500, 700, 850):
            w = np.exp(-((f1 - c) / 120) ** 2)
            y += w * reson(src, c, 4, sr)
        for c in (1000, 1400, 1800, 2200):
            w = np.exp(-((f2 - c) / 260) ** 2)
            y += 0.5 * w * reson(src, c, 5, sr)
        syl = smooth_rand(n, sr, rng.uniform(*rate) * 2.2, 0, 1) ** 1.6
        talk = (smooth_rand(n, sr, 0.25, 0, 1) > rng.uniform(0.35, 0.6)).astype(float)   # who's talking when
        talk = filt(talk, "lowpass", 2, sr, 1)
        out += y * syl * np.clip(talk, 0, 1) * rng.uniform(0.4, 1.0)
    out = filt(out, "lowpass", bright, sr)
    out = filt(out, "highpass", 140, sr)
    return out / (np.std(out) + 1e-9)


def wind_layer(n, sr, lo, hi, gust_rate=0.15, gust_depth=0.6, src="pink"):
    x = pink(n) if src == "pink" else white(n)
    # three overlapping bands, each with its own gusts: the colour of the wind drifts
    out = np.zeros(n)
    edges = np.geomspace(lo, hi, 4)
    for i in range(3):
        b = bp(x, edges[i], edges[i + 1], sr)
        g = 1 - gust_depth + gust_depth * smooth_rand(n, sr, gust_rate * rng.uniform(0.7, 1.4))
        out += b * g
    return out / (np.std(out) + 1e-9)


def whistle(n, sr, f, depth=0.25, q=30, rate=0.12):
    """a howl: noise through a narrow band whose pitch drifts (rendered in blocks)"""
    x = white(n)
    curve = f * (1 + depth * smooth_rand(n, sr, rate, -1, 1))
    out = np.zeros(n)
    blk = int(0.05 * sr)
    zi = None
    for s in range(0, n, blk):
        fc = float(np.mean(curve[s:s + blk]))
        b, a = signal.iirpeak(fc, q, fs=sr)
        if zi is None:
            zi = signal.lfilter_zi(b, a) * 0
        y, zi = signal.lfilter(b, a, x[s:s + blk], zi=zi)
        out[s:s + blk] = y
    amp = smooth_rand(n, sr, rate * 1.5, 0.1, 1) ** 2
    return out * amp / (np.std(out) + 1e-9)


# ---------------------------------------------------------------- ambience loops
LOOP = 16.0
XF = 1.5


def bed_len(sr, extra=0):
    return int((LOOP + XF + extra) * sr)


def scatter(buf, sr, rate, maker, gain=1.0, jitter=1.0):
    """drop rate events/second of maker() at random times (wrapping)"""
    k = int(len(buf) / sr * rate * rng.uniform(0.9, 1.1))
    for i in range(k):
        place(buf, maker(), rng.integers(0, len(buf)), gain * (rng.uniform(0.3, 1.0) if jitter else 1))


def bed_wind_calm(sr):
    n = bed_len(sr)
    w = wind_layer(n, sr, 120, 1400, 0.12, 0.7)
    leaves = filt(white(n), "highpass", 2500, sr) * smooth_rand(n, sr, 0.3, 0, 1) ** 3 * 0.12
    return w + leaves


def bed_wind_strong(sr):
    n = bed_len(sr)
    w = wind_layer(n, sr, 150, 3000, 0.25, 0.8)
    howl = whistle(n, sr, 620, 0.3, 25, 0.15) * 0.35
    return w + howl


def bed_blizzard(sr):
    n = bed_len(sr)
    w = wind_layer(n, sr, 180, 4500, 0.35, 0.75)
    howl = whistle(n, sr, 820, 0.35, 28, 0.2) * 0.45 + whistle(n, sr, 1240, 0.25, 35, 0.27) * 0.25
    snow = filt(white(n), "highpass", 4000, sr) * (0.5 + 0.5 * smooth_rand(n, sr, 0.8)) * 0.35
    low = filt(brown(n), "lowpass", 90, sr) * 0.6
    return w + howl + snow + low


def rain(sr, density, hiss, rumble):
    n = bed_len(sr)
    x = filt(pink(n), "bandpass", [800, 9000], sr) * hiss
    x *= 0.85 + 0.15 * smooth_rand(n, sr, 0.2)
    drops = np.zeros(n)
    scatter(drops, sr, density, lambda: droplet(sr, rng.uniform(1500, 5000), 1.0) * 0.6, 0.5)
    taps = np.zeros(n)   # drops on leaves and stone: short noise ticks
    def tap():
        m = int(rng.uniform(0.002, 0.006) * sr) + 4
        return bp(white(m) * env_exp(m, sr, 0.0002, 0.001), 1500, min(8000, sr / 2.2), sr)
    scatter(taps, sr, density * 3, tap, 0.6)
    low = filt(brown(n), "lowpass", 180, sr) * rumble
    return x + drops * 0.5 + taps * 0.6 + low


def bed_rain_light(sr):
    return rain(sr, 60, 0.5, 0.15)


def bed_rain_heavy(sr):
    return rain(sr, 220, 1.0, 0.5)


def bed_campfire(sr):
    n = bed_len(sr)
    roar = filt(brown(n), "lowpass", 260, sr) * (0.6 + 0.4 * smooth_rand(n, sr, 0.8))
    flutter = bp(pink(n), 300, 1200, sr) * smooth_rand(n, sr, 3, 0.05, 0.4) * 0.5
    cr = np.zeros(n)
    t = 0
    while t < n:   # crackles come in clusters
        burst = rng.integers(1, 7)
        for i in range(burst):
            place(cr, crackle_burst(sr, rng.uniform(0.6, 1.6)), t + rng.integers(0, int(0.15 * sr)), rng.uniform(0.3, 1.0))
        t += int(rng.exponential(0.35) * sr) + int(0.04 * sr)
    pops = np.zeros(n)
    for i in range(int(LOOP / 2.5)):
        p = modal([rng.uniform(700, 1500)], [1], [0.015], 0.06, sr)   # a knot popping in the wood
        place(pops, p, rng.integers(0, n), rng.uniform(0.5, 1))
    return roar * 0.9 + flutter + cr * 2.2 + pops * 0.6


def bed_hearth(sr):
    x = bed_campfire(sr) * 0.8
    x = filt(x, "lowpass", 5000, sr)
    n = len(x)
    x += filt(brown(n), "lowpass", 140, sr) * 0.4
    return reverb(x, sr, wet=0.25, dur=0.9, decay=0.25, bright=3500, loop=True)


def bed_river(sr):
    n = bed_len(sr)
    body = np.zeros(n)
    for lo, hi, r in ((200, 700, 2.5), (600, 1800, 4.0), (1500, 4500, 6.0)):
        body += bp(pink(n), lo, hi, sr) * smooth_rand(n, sr, r, 0.3, 1.0)
    gurgle = np.zeros(n)
    scatter(gurgle, sr, 28, lambda: droplet(sr, rng.uniform(300, 1100), 1.0), 0.6)
    return body + gurgle * 0.9


def bed_waterfall(sr):
    n = bed_len(sr)
    x = pink(n) * 0.8 + brown(n) * 0.5
    x = filt(x, "lowpass", 5500, sr)
    x *= 0.9 + 0.1 * smooth_rand(n, sr, 1.5)
    spray = filt(white(n), "highpass", 3000, sr) * 0.2 * smooth_rand(n, sr, 2, 0.5, 1)
    return x + spray


def bed_sea(sr):
    period = 8.0   # two waves in the 16 s loop
    n = bed_len(sr)
    t = np.arange(n) / sr
    ph = (t % period) / period
    swell = np.where(ph < 0.55, (ph / 0.55) ** 2, np.exp(-(ph - 0.55) / 0.15))   # rise, crash, wash back
    jitter = smooth_rand(n, sr, 0.3, 0.8, 1.1)
    low = filt(brown(n), "lowpass", 400, sr) * (0.4 + 0.8 * swell) * jitter
    wash = bp(pink(n), 600, 6000, sr) * (np.clip(swell - 0.4, 0, 1) ** 1.2) * 0.9 * jitter
    fizz = filt(white(n), "highpass", 3500, sr) * np.clip(np.where(ph > 0.55, np.exp(-(ph - 0.55) / 0.3), 0), 0, 1) * 0.12
    return low + wash + fizz


def ice_creak(sr):
    d = rng.uniform(0.4, 1.4)
    n = int(d * sr)
    f = rng.uniform(70, 160)
    # stick-slip friction: a pulse train whose rate wanders, through a wooden-ish resonance
    rate = f * (1 + 0.4 * smooth_rand(n, sr, 6, -1, 1))
    ph = np.cumsum(rate) / sr
    pulses = (np.diff(np.floor(ph), prepend=0) > 0).astype(float)
    s = reson(pulses, rng.uniform(350, 700), 6, sr) + 0.5 * reson(pulses, rng.uniform(900, 1600), 8, sr)
    s *= np.sin(np.linspace(0, np.pi, n)) ** 0.6
    return s


def ice_groan(sr):
    d = rng.uniform(1.5, 3.0)
    n = int(d * sr)
    s = tone(rng.uniform(45, 70), d, sr, "saw", glide=rng.uniform(0.6, 1.5))
    s = filt(s, "lowpass", 300, sr) * np.sin(np.linspace(0, np.pi, n)) ** 1.2
    return s


def ice_crack(sr):
    d = 1.2
    s = modal([rng.uniform(1800, 2600) * k for k in (1, 1.47, 2.09, 2.91)], [1, 0.6, 0.4, 0.25], [0.25, 0.18, 0.12, 0.08], d, sr)
    n = len(s)
    s += filt(white(n), "highpass", 1500, sr) * env_exp(n, sr, 0.0005, 0.01) * 2
    # the long "pew" of a big ice sheet: a dispersive downward chirp
    s += 0.3 * tone(3500, d, sr, glide=0.08) * env_exp(n, sr, 0.001, 0.15)
    return s


def bed_ice(sr):
    n = bed_len(sr)
    wind = wind_layer(n, sr, 150, 1800, 0.12, 0.6) * 0.45
    ev = np.zeros(n)
    for i in range(5):
        place(ev, ice_creak(sr), rng.integers(0, n), rng.uniform(0.3, 0.8))
    for i in range(2):
        place(ev, ice_groan(sr), rng.integers(0, n), rng.uniform(0.5, 0.9))
    place(ev, ice_crack(sr), rng.integers(0, n), 0.35)
    ev = reverb(ev, sr, wet=0.45, dur=2.5, decay=0.8, bright=3000, loop=True)
    return wind + ev * 0.9


def bed_cave(sr):
    n = bed_len(sr)
    rum = filt(brown(n), "lowpass", 110, sr) * (0.7 + 0.3 * smooth_rand(n, sr, 0.1))
    air = bp(pink(n), 200, 900, sr) * 0.12
    drips = np.zeros(n)
    for i in range(int(LOOP * 0.9)):
        place(drips, droplet(sr, rng.uniform(700, 1700)), rng.integers(0, n), rng.uniform(0.15, 0.7))
    drips = reverb(drips, sr, wet=0.65, dur=3.0, decay=1.0, bright=4000, pre=0.03, loop=True)
    return rum * 0.9 + air + drips * 1.4


def bed_forest_day(sr):
    n = bed_len(sr)
    leaves = wind_layer(n, sr, 300, 5000, 0.2, 0.8) * 0.3
    leaves = filt(leaves, "highpass", 400, sr)
    birds = np.zeros(n)
    for i in range(int(LOOP * 0.8)):
        place(birds, bird_call(sr), rng.integers(0, n), rng.uniform(0.15, 0.6))
    birds = reverb(birds, sr, wet=0.35, dur=1.5, decay=0.4, bright=6000, loop=True)
    t = np.arange(n) / sr   # far insects: a faint buzzing shimmer
    bugs = filt(white(n), "bandpass", [6500, 9000], sr) * (0.5 + 0.5 * np.sin(2 * np.pi * 37 * t)) * 0.05
    return leaves + birds + bugs


def bed_forest_night(sr):
    n = bed_len(sr)
    air = wind_layer(n, sr, 120, 1200, 0.1, 0.6) * 0.25
    cr = np.zeros(n)
    for k in range(5):   # five crickets, each with its own pitch and rhythm
        f = rng.uniform(4000, 5400)
        per = rng.uniform(0.35, 0.8)
        pul = int(rng.integers(2, 5))
        g = rng.uniform(0.15, 0.6)
        t0 = rng.uniform(0, per)
        t = t0
        while t < LOOP + XF:
            if rng.random() > 0.15:
                place(cr, cricket(sr, f * rng.uniform(0.995, 1.005), pul), int(t * sr), g)
            t += per * rng.uniform(0.95, 1.05)
    owl = np.zeros(n)
    place(owl, owl_hoot(sr), int(rng.uniform(2, 10) * sr), 0.5)
    owl = reverb(owl, sr, wet=0.5, dur=2.0, decay=0.6, bright=2500, loop=True)
    return air + cr * 0.6 + owl


def hammer_hit(sr, f0=None):
    f0 = f0 or rng.uniform(1700, 2100)
    return modal([f0, f0 * 1.39, f0 * 1.96, f0 * 2.71, 420], [1, 0.7, 0.45, 0.25, 0.4], [0.35, 0.25, 0.15, 0.1, 0.05], 0.8, sr)


def bed_town(sr):
    n = bed_len(sr)
    crowd = voice_babble(n, sr, voices=22, bright=2400) * 0.8
    crowd = reverb(crowd, sr, wet=0.3, dur=1.2, decay=0.35, bright=3000, loop=True)
    steps = np.zeros(n)
    def step():
        m = int(0.05 * sr)
        return filt(white(m) * env_exp(m, sr, 0.001, 0.008), "bandpass", [300, 2000], sr)
    t = 0.0
    while t < LOOP + XF:   # passers-by
        place(steps, step(), int(t * sr), rng.uniform(0.1, 0.35))
        t += rng.uniform(0.25, 0.7)
    far = np.zeros(n)
    for i in range(3):   # a smith far off and a cart rumbling past
        at = rng.integers(0, n)
        for j in range(rng.integers(2, 4)):
            place(far, hammer_hit(sr) * 0.6, at + int(j * 0.45 * sr), 0.12)
    cart = filt(brown(int(5 * sr)), "lowpass", 300, sr) * np.sin(np.linspace(0, np.pi, int(5 * sr))) ** 2 * 0.25
    place(far, cart, rng.integers(0, n))
    far = reverb(far, sr, wet=0.5, dur=1.6, decay=0.5, bright=2500, loop=True)
    return crowd + steps * 0.5 + far


def mug_clink(sr):
    if rng.random() < 0.5:   # ceramic/wood thunk
        f = rng.uniform(350, 600)
        return modal([f, f * 2.3, f * 3.9], [1, 0.4, 0.2], [0.04, 0.03, 0.02], 0.2, sr)
    f = rng.uniform(2200, 3000)   # pewter tankards touching
    return modal([f, f * 1.37, f * 2.2], [1, 0.6, 0.3], [0.12, 0.08, 0.05], 0.4, sr) * 0.6


def bed_tavern(sr):
    n = bed_len(sr)
    crowd = voice_babble(n, sr, voices=14, bright=3000, rate=(3.5, 6)) * 0.9
    clinks = np.zeros(n)
    for i in range(int(LOOP * 0.9)):
        place(clinks, mug_clink(sr), rng.integers(0, n), rng.uniform(0.15, 0.6))
    fire = bed_campfire(sr)[:n] * 0.25
    x = crowd + clinks * 0.7 + fire
    return reverb(x, sr, wet=0.3, dur=1.0, decay=0.3, bright=3500, loop=True)


def bed_forge(sr):
    n = bed_len(sr)
    fire = filt(brown(n), "lowpass", 300, sr) * (0.6 + 0.4 * smooth_rand(n, sr, 1.0))
    hits = np.zeros(n)
    t = rng.uniform(0, 1)
    while t < LOOP + XF:
        k = int(rng.integers(2, 5))
        f0 = rng.uniform(1750, 2050)
        for j in range(k):
            place(hits, hammer_hit(sr, f0 * rng.uniform(0.99, 1.01)), int((t + j * 0.42) * sr), rng.uniform(0.6, 1.0) * (0.6 if j % 2 else 1))
        t += k * 0.42 + rng.uniform(1.2, 2.8)
    bell = np.zeros(n)   # the bellows: a slow breath every few seconds
    t = rng.uniform(0, 3)
    while t < LOOP + XF:
        m = int(1.4 * sr)
        b = filt(pink(m), "lowpass", 700, sr) * np.sin(np.linspace(0, np.pi, m)) ** 2
        place(bell, b, int(t * sr), 0.7)
        t += rng.uniform(4, 6)
    x = fire * 0.6 + hits * 0.55 + bell * 0.6
    return reverb(x, sr, wet=0.3, dur=1.3, decay=0.35, bright=4000, loop=True)


def frog(sr):
    kind = rng.integers(0, 2)
    if kind == 0:   # a croak: buzzy pulse burst through a throat formant
        d = rng.uniform(0.15, 0.35)
        n = int(d * sr)
        rate = rng.uniform(25, 60)
        ph = np.cumsum(np.full(n, rate)) / sr
        pulses = (np.diff(np.floor(ph), prepend=0) > 0).astype(float)
        f = rng.uniform(300, 700)
        s = reson(pulses, f, 8, sr) + 0.5 * reson(pulses, f * 2.2, 10, sr)
        return s * np.sin(np.linspace(0, np.pi, n)) ** 0.5
    parts = []   # a ribbit: two quick buzzy notes
    for i in range(2):
        d = 0.07
        n = int(d * sr)
        s = tone(rng.uniform(150, 260), d, sr, "saw", glide=1.2)
        s = reson(s, rng.uniform(900, 1500), 6, sr) * np.sin(np.linspace(0, np.pi, n))
        parts += [s, np.zeros(int(0.04 * sr))]
    return np.concatenate(parts)


def bed_marsh(sr):
    n = bed_len(sr)
    air = wind_layer(n, sr, 100, 900, 0.1, 0.5) * 0.25
    frogs = np.zeros(n)
    for k in range(4):   # a few frogs, each repeating its own call
        call = frog(sr)
        t = rng.uniform(0, 2)
        per = rng.uniform(0.7, 1.8)
        g = rng.uniform(0.2, 0.7)
        while t < LOOP + XF:
            if rng.random() > 0.25:
                place(frogs, call * rng.uniform(0.8, 1.0), int(t * sr), g)
            t += per * rng.uniform(0.85, 1.2)
    frogs = reverb(frogs, sr, wet=0.3, dur=1.4, decay=0.4, bright=3500, loop=True)
    bubbles = np.zeros(n)
    scatter(bubbles, sr, 1.5, lambda: droplet(sr, rng.uniform(200, 500)), 0.5)
    t = np.arange(n) / sr
    bugs = filt(white(n), "bandpass", [5000, 7500], sr) * (0.5 + 0.5 * np.sin(2 * np.pi * 23 * t)) * 0.06
    return air + frogs + bubbles + bugs


def bed_ashwind(sr):
    n = bed_len(sr)
    w = wind_layer(n, sr, 80, 900, 0.18, 0.75) * 1.0
    grit = filt(white(n), "bandpass", [2500, 7000], sr) * smooth_rand(n, sr, 0.5, 0.1, 0.6) * 0.3   # ash hissing past
    embers = np.zeros(n)
    scatter(embers, sr, 6, lambda: crackle_burst(sr, 0.5), 0.6)
    rum = filt(brown(n), "lowpass", 60, sr) * 0.7 * smooth_rand(n, sr, 0.08, 0.4, 1)   # the mountain grumbling
    return w + grit + embers * 1.2 + rum


def bed_gate(sr):
    n = bed_len(sr)
    t = np.arange(n) / sr
    # hum: detuned low tones beating (periods fit the loop), a ring-modded shimmer and a breathing whisper
    hum = sum(a * np.sin(2 * np.pi * f * t) for f, a in ((55.0, 1), (55.0 + 1 / 4, 0.8), (82.5 + 1 / 8, 0.4), (110.0 + 3 / 16, 0.25)))
    shimmer = np.sin(2 * np.pi * 880 * t) * np.sin(2 * np.pi * (3 / 16) * t) * np.sin(2 * np.pi * 1318.5 * t) * 0.08
    whisper = bp(pink(n), 1500, 4500, sr) * smooth_rand(n, sr, 0.6, 0, 1) ** 3 * 0.35
    ghost = np.zeros(n)
    for i in range(3):
        d = rng.uniform(1.5, 3)
        m = int(d * sr)
        g = tone(rng.uniform(300, 600), d, sr, glide=rng.uniform(0.6, 1.6)) * np.sin(np.linspace(0, np.pi, m)) ** 2
        place(ghost, g, rng.integers(0, n), 0.12)
    x = hum * 0.5 + shimmer + whisper + ghost
    return reverb(x, sr, wet=0.4, dur=2.5, decay=0.9, bright=2500, loop=True)


def bed_realm(sr):
    n = bed_len(sr)
    t = np.arange(n) / sr
    # a dark drone pad: stacked fifths and a minor second, slowly opening and closing (all periods divide 16 s)
    x = np.zeros(n)
    for f, a in ((41.2, 1), (61.7, 0.6), (82.4, 0.5), (87.3, 0.25), (123.5, 0.3), (164.8, 0.15)):
        s = sum((1 / k) * np.sin(2 * np.pi * f * k * t + rng.random() * 6) for k in range(1, 6))
        x += a * s * (0.7 + 0.3 * np.sin(2 * np.pi * t / 16 + rng.random() * 6))
    x = filt(x, "lowpass", 900, sr)
    air = wind_layer(n, sr, 100, 1200, 0.1, 0.7) * 0.35
    whisper = bp(pink(n), 2000, 5000, sr) * smooth_rand(n, sr, 0.4, 0, 1) ** 4 * 0.2
    y = x / (np.std(x) + 1e-9) * 0.7 + air + whisper
    return reverb(y, sr, wet=0.45, dur=3.0, decay=1.0, bright=2000, loop=True)


BEDS = {
    "wind-calm": bed_wind_calm, "wind-strong": bed_wind_strong, "blizzard": bed_blizzard,
    "rain-light": bed_rain_light, "rain-heavy": bed_rain_heavy,
    "campfire": bed_campfire, "hearth": bed_hearth,
    "river": bed_river, "waterfall": bed_waterfall, "sea": bed_sea, "ice": bed_ice,
    "cave": bed_cave, "forest-day": bed_forest_day, "forest-night": bed_forest_night,
    "town": bed_town, "tavern": bed_tavern, "forge": bed_forge, "marsh": bed_marsh,
    "ashwind": bed_ashwind, "gate": bed_gate, "realm": bed_realm,
}


# ---------------------------------------------------------------- one-shot ambience events and footsteps
def thunder(sr):
    d = rng.uniform(5, 7)
    n = int(d * sr)
    t = np.arange(n) / sr
    crack = filt(white(n), "bandpass", [400, 5000], sr) * env_exp(n, sr, 0.003, 0.08) * 1.5
    roll = filt(brown(n), "lowpass", 220, sr)
    rum = np.zeros(n)   # the rolling: a few swells of rumble one after another
    tt = rng.uniform(0.05, 0.3)
    while tt < d - 1:
        m = int(rng.uniform(0.6, 1.6) * sr)
        place(rum, np.sin(np.linspace(0, np.pi, m)) ** 2 * rng.uniform(0.4, 1), int(tt * sr))
        tt += rng.uniform(0.25, 0.8)
    rum = rum[:n] * np.exp(-t / (d * 0.45))
    x = crack + roll * rum * 1.3 + filt(white(n), "lowpass", 900, sr) * rum * 0.2
    x = reverb(x, sr, wet=0.4, dur=2.5, decay=0.9, bright=1500, pre=0.03)
    return fade(trim_tail(x, sr), sr, 0.001, 0.3)


def step_snow(sr):
    d = rng.uniform(0.16, 0.22)
    n = int(d * sr)
    grains = np.zeros(n)
    for i in range(int(rng.uniform(60, 110))):   # crunch: many tiny compressions
        at = int((rng.beta(1.6, 2.6)) * n * 0.9)
        m = int(rng.uniform(0.0006, 0.002) * sr) + 4
        g = white(m) * np.linspace(1, 0, m)
        place(grains, g, at, rng.uniform(0.2, 1))
    x = bp(grains, 900, 6000, sr) + 0.4 * filt(grains, "lowpass", 400, sr)
    return fade(x, sr, 0.002, 0.02)


def step_grass(sr):
    d = 0.22
    n = int(d * sr)
    thud = filt(white(n), "lowpass", 300, sr) * env_exp(n, sr, 0.004, 0.025) * 1.2
    swish = bp(white(n), 1500, 6000, sr) * env_adsr(n, sr, 0.02, 0.03, 0.04) * 0.35 * rng.uniform(0.7, 1.2)
    return fade(thud + swish, sr)


def step_stone(sr):
    d = 0.16
    n = int(d * sr)
    tap = bp(white(n), 1500, 5000, sr) * env_exp(n, sr, 0.0005, 0.006) * 1.3
    body = tone(rng.uniform(150, 200), d, sr, glide=0.7) * env_exp(n, sr, 0.001, 0.015) * 0.5
    scuff = bp(white(n), 800, 3000, sr) * env_adsr(n, sr, 0.02, 0.02, 0.02) * 0.25
    return fade(reverb(tap + body + scuff, sr, wet=0.12, dur=0.3, decay=0.06)[:n], sr)


def step_marsh(sr):
    d = 0.3
    n = int(d * sr)
    x = white(n) * env_adsr(n, sr, 0.01, 0.06, 0.05)
    y = np.zeros(n)
    blk = int(0.01 * sr)
    zi = None
    for s in range(0, n, blk):   # squelch: a resonance sweeping up as the boot pulls out
        fc = 400 + 1400 * (s / n)
        b, a = signal.iirpeak(fc, 6, fs=sr)
        if zi is None:
            zi = signal.lfilter_zi(b, a) * 0
        yy, zi = signal.lfilter(b, a, x[s:s + blk], zi=zi)
        y[s:s + blk] = yy
    y += filt(white(n), "lowpass", 250, sr) * env_exp(n, sr, 0.003, 0.03) * 0.6
    place(y, droplet(sr, rng.uniform(300, 600)) * 0.5, int(0.12 * sr))
    return fade(y, sr)


def step_hoof(sr):
    d = 0.32
    n = int(d * sr)
    x = np.zeros(n)
    for at in (0, rng.uniform(0.085, 0.11)):
        f = rng.uniform(380, 520)
        k = modal([f, f * 2.4, 180], [1, 0.5, 0.8], [0.02, 0.012, 0.03], 0.12, sr)
        k += bp(white(len(k)), 1000, 4000, sr) * env_exp(len(k), sr, 0.0005, 0.004)
        place(x, k, int(at * sr), rng.uniform(0.8, 1))
    return fade(x, sr)


# ---------------------------------------------------------------- effects
def whoosh(sr, d, lo, hi, up=True, q=1.5):
    n = int(d * sr)
    x = pink(n)
    y = np.zeros(n)
    blk = int(0.005 * sr)
    zi = None
    for s in range(0, n, blk):
        p = s / n
        fc = lo * (hi / lo) ** (p if up else 1 - p)
        b, a = signal.iirpeak(min(fc, sr / 2.3), q, fs=sr)
        if zi is None:
            zi = signal.lfilter_zi(b, a) * 0
        yy, zi = signal.lfilter(b, a, x[s:s + blk], zi=zi)
        y[s:s + blk] = yy
    return y * np.sin(np.linspace(0, np.pi, n)) ** 1.5


def fx_spell_fire(sr):
    d = 0.9
    n = int(d * sr)
    w = whoosh(sr, d, 250, 2500, True, 1.2)
    roar = filt(brown(n), "lowpass", 250, sr) * env_adsr(n, sr, 0.08, 0.2, 0.25) * 0.9
    cr = np.zeros(n)
    for i in range(30):
        place(cr, crackle_burst(sr), int(rng.uniform(0.15, 0.85) * n), rng.uniform(0.2, 0.8))
    x = w + roar + cr * 0.8
    return reverb(x, sr, wet=0.2, dur=1.0, decay=0.3)


def fx_spell_frost(sr):
    d = 1.0
    n = int(d * sr)
    hiss = filt(white(n), "highpass", 3000, sr) * env_adsr(n, sr, 0.05, 0.1, 0.2) * 0.4
    pings = np.zeros(n)
    for i in range(14):
        f = rng.uniform(2500, 7500)
        place(pings, modal([f, f * 1.51, f * 2.3], [1, 0.5, 0.3], [0.15, 0.1, 0.06], 0.5, sr), int(rng.uniform(0, 0.45) * n), rng.uniform(0.15, 0.5))
    crack = np.zeros(n)
    for i in range(20):
        place(crack, crackle_burst(sr, 0.4), int(rng.uniform(0.02, 0.4) * n), rng.uniform(0.2, 0.7))
    w = whoosh(sr, d, 1500, 6000, True, 2) * 0.5
    return reverb(hiss + pings + crack + w, sr, wet=0.35, dur=1.4, decay=0.4, bright=8000)


def fx_spell_shock(sr):
    d = 0.7
    n = int(d * sr)
    t = np.arange(n) / sr
    f = 70 * (1 + 0.6 * smooth_rand(n, sr, 40, -1, 1))
    buzz = (2 * ((np.cumsum(f) / sr) % 1) - 1)
    buzz = filt(buzz, "highpass", 200, sr) * (smooth_rand(n, sr, 60, 0, 1) > 0.35)
    sizzle = filt(white(n), "highpass", 3500, sr) * smooth_rand(n, sr, 80, 0, 1) ** 2
    zap = tone(3000, d, sr, glide=0.1) * env_exp(n, sr, 0.001, 0.04) * 0.6
    snaps = np.zeros(n)
    for i in range(12):
        m = int(0.003 * sr)
        place(snaps, white(m) * 2, int(rng.uniform(0, 0.7) * n))
    x = (buzz * 0.6 + sizzle * 0.6 + snaps) * env_adsr(n, sr, 0.005, 0.25, 0.12) + zap
    return reverb(soft(x, 1.8), sr, wet=0.15, dur=0.8, decay=0.2)


def fx_spell_ward(sr):
    d = 1.4
    n = int(d * sr)
    t = np.arange(n) / sr
    hum = sum(a * np.sin(2 * np.pi * f * t) for f, a in ((220, 1), (221.5, 0.8), (330, 0.4), (440.8, 0.3)))
    shim = sum(np.sin(2 * np.pi * f * t) * 0.15 for f in (1320, 1760, 2640)) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * t))
    x = (hum * 0.5 + shim) * env_adsr(n, sr, 0.15, 0.6, 0.25)
    x += whoosh(sr, d, 300, 1500, True, 2) * 0.4
    return reverb(x, sr, wet=0.4, dur=1.8, decay=0.5, bright=6000)


def fx_spell_summon(sr):
    d = 1.6
    n = int(d * sr)
    swell = filt(pink(n), "lowpass", 1500, sr) * (np.linspace(0, 1, n) ** 3) * 0.8   # a reversed rush in
    boom = np.zeros(n)
    k = int(0.9 * sr)
    b = tone(70, 0.7, sr, glide=0.5) * env_exp(int(0.7 * sr), sr, 0.002, 0.18) * 1.3
    b += filt(white(len(b)), "lowpass", 500, sr) * env_exp(len(b), sr, 0.001, 0.06)
    place(boom, b, k)
    rift = tone(180, d, sr, "saw", glide=2.5)
    rift = filt(rift, "lowpass", 1200, sr) * np.sin(np.linspace(0, np.pi, n)) ** 2 * 0.25
    x = np.concatenate([swell[:k], np.zeros(n - k)]) + boom + rift
    return reverb(x, sr, wet=0.4, dur=2.0, decay=0.6, bright=3000)


def fx_ember(sr):
    d = 1.2
    n = int(d * sr)
    w = whoosh(sr, d, 150, 1800, True, 1.0)
    sub = tone(55, d, sr, glide=1.6) * env_adsr(n, sr, 0.1, 0.2, 0.3) * 0.7
    warm = sum(np.sin(2 * np.pi * f * np.arange(n) / sr) for f in (220, 277.2, 329.6)) * env_adsr(n, sr, 0.3, 0.3, 0.3) * 0.15
    sparks = np.zeros(n)
    for i in range(40):
        place(sparks, crackle_burst(sr, 0.5), int(rng.uniform(0.3, 0.95) * n), rng.uniform(0.1, 0.6))
    return reverb(w + sub + warm + sparks * 0.7, sr, wet=0.35, dur=1.6, decay=0.45)


def fx_hit_crit(sr):
    d = 0.7
    n = int(d * sr)
    smack = filt(white(n), "bandpass", [600, 3500], sr) * env_exp(n, sr, 0.001, 0.02) * 1.5
    thump = tone(90, d, sr, glide=0.4) * env_exp(n, sr, 0.002, 0.08) * 1.4
    ring = modal([1400, 2100, 3300], [0.4, 0.3, 0.15], [0.25, 0.18, 0.1], d, sr)
    return reverb(soft(smack + thump + ring, 2.0), sr, wet=0.2, dur=0.8, decay=0.25)


def fx_death_shatter(sr):
    d = 1.3
    n = int(d * sr)
    x = filt(white(n), "highpass", 1200, sr) * env_exp(n, sr, 0.001, 0.05) * 1.2
    for i in range(45):
        f = rng.uniform(2000, 9000)
        place(x, modal([f, f * 1.43], [1, 0.4], [0.06, 0.04], 0.2, sr), int(rng.beta(1.2, 4) * n * 0.8), rng.uniform(0.1, 0.5))
    x += tone(110, d, sr, glide=0.5) * env_exp(n, sr, 0.002, 0.07) * 0.6
    return reverb(x, sr, wet=0.3, dur=1.2, decay=0.35, bright=9000)


def fx_block(sr):
    d = 0.5
    n = int(d * sr)
    wood = modal([180, 410, 690, 1050], [1, 0.6, 0.35, 0.2], [0.06, 0.04, 0.03, 0.02], d, sr)
    metal = modal([1250, 1830, 2760], [0.35, 0.25, 0.12], [0.18, 0.12, 0.08], d, sr)
    slap = filt(white(n), "bandpass", [500, 3000], sr) * env_exp(n, sr, 0.0005, 0.012)
    return reverb(soft(wood + metal + slap, 1.5), sr, wet=0.15, dur=0.6, decay=0.15)


def fx_miss(sr):
    return whoosh(sr, 0.32, 300, 1800, True, 2.2) * 1.2


def fx_arrow(sr):
    d = 0.6
    n = int(d * sr)
    f = rng.uniform(95, 120)   # the bowstring: a plucked low string, a quick thump on the limbs
    t = np.arange(n) / sr
    string = sum((1 / k ** 1.3) * np.sin(2 * np.pi * f * k * t) for k in range(1, 8)) * np.exp(-t / 0.08)
    thump = filt(white(n), "lowpass", 600, sr) * env_exp(n, sr, 0.001, 0.01)
    fly = np.zeros(n)
    place(fly, whoosh(sr, 0.35, 900, 3500, False, 3) * 0.7, int(0.03 * sr))
    return string * 0.7 + thump + fly


def fx_trap(sr):
    d = 0.5
    n = int(d * sr)
    snap = modal([900, 1500, 2600, 3900], [1, 0.7, 0.5, 0.3], [0.05, 0.04, 0.03, 0.02], d, sr)
    spring = tone(400, d, sr, glide=0.6) * env_exp(n, sr, 0.001, 0.1) * 0.2 * np.sin(2 * np.pi * 30 * t_axis(d, sr))
    clack = np.zeros(n)
    place(clack, modal([700, 1100], [1, 0.5], [0.02, 0.015], 0.08, sr), int(0.045 * sr), 0.8)
    return soft(snap + spring + clack, 1.5)


def fx_knockdown(sr):
    d = 0.9
    n = int(d * sr)
    body = filt(white(n), "lowpass", 220, sr) * env_exp(n, sr, 0.003, 0.06) * 1.6
    body += tone(60, d, sr, glide=0.6) * env_exp(n, sr, 0.002, 0.09)
    gear = np.zeros(n)
    for i in range(10):
        f = rng.uniform(1500, 3800)
        place(gear, modal([f, f * 1.5], [1, 0.4], [0.04, 0.03], 0.1, sr), int(rng.uniform(0.02, 0.25) * sr), rng.uniform(0.1, 0.35))
    dust = filt(white(n), "bandpass", [800, 4000], sr) * env_adsr(n, sr, 0.03, 0.1, 0.12) * 0.15
    return reverb(soft(body + gear + dust, 1.4), sr, wet=0.15, dur=0.8, decay=0.2)


def coin_ping(sr, f):
    return modal([f, f * 2.76, f * 5.4, f * 8.9], [1, 0.5, 0.25, 0.1], [0.25, 0.12, 0.07, 0.04], 0.6, sr)


def fx_coin(sr):
    d = 0.7
    n = int(d * sr)
    x = np.zeros(n)
    k = int(rng.integers(3, 6))
    for i in range(k):
        place(x, coin_ping(sr, rng.uniform(2800, 4200)), int((0.015 + i * rng.uniform(0.03, 0.07)) * sr), rng.uniform(0.4, 1))
    return reverb(x, sr, wet=0.15, dur=0.5, decay=0.12, bright=9000)


def leather(sr, d, vol=1.0):
    n = int(d * sr)
    x = bp(white(n), 500, 3500, sr) * smooth_rand(n, sr, 40, 0, 1) ** 2 * np.sin(np.linspace(0, np.pi, n))
    return x * vol


def fx_pickup(sr):
    d = 0.35
    n = int(d * sr)
    x = leather(sr, d, 0.8)
    place(x, coin_ping(sr, rng.uniform(1600, 2200)) * 0.2, int(0.12 * sr))
    x += filt(white(n), "lowpass", 300, sr) * env_exp(n, sr, 0.002, 0.02) * 0.5
    return x


def fx_equip(sr):
    d = 0.6
    n = int(d * sr)
    x = leather(sr, 0.25, 0.6)
    x = np.concatenate([x, np.zeros(n - len(x))])
    f = rng.uniform(900, 1400)
    place(x, modal([f, f * 1.6, f * 2.4], [1, 0.6, 0.3], [0.12, 0.08, 0.05], 0.35, sr) * 0.5, int(0.14 * sr))
    place(x, modal([f * 1.2, f * 1.9], [1, 0.5], [0.06, 0.04], 0.2, sr) * 0.35, int(0.21 * sr))
    return reverb(x, sr, wet=0.12, dur=0.4, decay=0.1)


def fx_lockpick(sr):
    d = 0.12
    n = int(d * sr)
    f = rng.uniform(3000, 4200)
    return modal([f, f * 1.7], [1, 0.4], [0.012, 0.008], d, sr) + bp(white(n), 2000, 8000, sr) * env_exp(n, sr, 0.0003, 0.002) * 0.6


def fx_lockpick_break(sr):
    d = 0.5
    n = int(d * sr)
    snap = filt(white(n), "highpass", 2500, sr) * env_exp(n, sr, 0.0003, 0.004) * 1.5
    ping = modal([3900, 6100, 8300], [1, 0.6, 0.3], [0.1, 0.06, 0.04], d, sr) * 0.6
    tink = np.zeros(n)
    for i, at in enumerate((0.12, 0.2, 0.25)):   # the broken tip bouncing away
        place(tink, modal([rng.uniform(4500, 6500)], [1], [0.02], 0.05, sr), int(at * sr), 0.4 / (i + 1))
    return snap + ping + tink


def fx_lock_open(sr):
    d = 0.5
    n = int(d * sr)
    x = modal([620, 1300, 2100], [1, 0.6, 0.3], [0.05, 0.03, 0.02], d, sr)
    place(x, modal([400, 900], [1, 0.5], [0.04, 0.03], 0.15, sr), int(0.09 * sr), 0.9)
    x += filt(white(n), "lowpass", 400, sr) * env_exp(n, sr, 0.003, 0.03) * 0.4
    return reverb(x, sr, wet=0.12, dur=0.4, decay=0.1)


def creak(sr, d, f0=90, f1=150, res=(600, 1300)):
    n = int(d * sr)
    rate = np.linspace(f0, f1, n) * (1 + 0.25 * smooth_rand(n, sr, 12, -1, 1))
    ph = np.cumsum(rate) / sr
    pulses = (np.diff(np.floor(ph), prepend=0) > 0).astype(float) * (0.6 + 0.4 * rng.random(n))
    s = reson(pulses, res[0], 7, sr) + 0.6 * reson(pulses, res[1], 9, sr)
    return s * np.sin(np.linspace(0, np.pi, n)) ** 0.5


def fx_chest(sr):
    d = 1.0
    n = int(d * sr)
    x = np.zeros(n)
    place(x, creak(sr, 0.55, 70, 140, (500, 1100)) * 0.5, int(0.05 * sr))
    place(x, modal([220, 470, 760], [1, 0.5, 0.25], [0.06, 0.04, 0.03], 0.3, sr), int(0.62 * sr), 0.9)   # the lid falls back
    place(x, filt(white(int(0.2 * sr)), "lowpass", 300, sr) * env_exp(int(0.2 * sr), sr, 0.002, 0.03), int(0.62 * sr), 0.8)
    return reverb(x, sr, wet=0.2, dur=0.7, decay=0.2)


def fx_door(sr):
    d = 1.3
    n = int(d * sr)
    x = np.zeros(n)
    place(x, modal([1500, 2300], [1, 0.5], [0.03, 0.02], 0.1, sr), 0, 0.4)   # the latch
    place(x, creak(sr, 0.8, 50, 95, (420, 900)) * 0.6, int(0.08 * sr))
    place(x, modal([95, 210, 330], [1, 0.4, 0.2], [0.1, 0.06, 0.04], 0.4, sr), int(0.9 * sr), 0.8)   # it swings shut
    place(x, filt(white(int(0.2 * sr)), "lowpass", 250, sr) * env_exp(int(0.2 * sr), sr, 0.002, 0.03), int(0.9 * sr), 0.9)
    return reverb(x, sr, wet=0.25, dur=0.9, decay=0.25)


def paper(sr, d, rate=60, lo=1200, hi=7000):
    n = int(d * sr)
    grains = np.zeros(n)
    for i in range(int(d * rate * 10)):
        m = int(rng.uniform(0.001, 0.004) * sr) + 4
        place(grains, white(m) * np.hanning(m), int(rng.beta(2, 2) * n), rng.uniform(0.1, 1))
    x = bp(grains, lo, hi, sr) + 0.3 * bp(white(n), 2000, 6000, sr) * np.sin(np.linspace(0, np.pi, n)) ** 2
    return x


def fx_page(sr):
    d = 0.35
    x = paper(sr, d, 50)
    n = len(x)
    x += whoosh(sr, d, 800, 3000, True, 1.5) * 0.4   # the leaf turning over
    return fade(x, sr)


def fx_map(sr):
    d = 0.9
    x = paper(sr, d, 70, 600, 6000)
    n = len(x)
    x *= 0.6 + 0.4 * smooth_rand(n, sr, 8)
    x += filt(white(n), "lowpass", 300, sr) * env_exp(n, sr, 0.003, 0.04) * 0.4   # spread on the table
    return fade(x, sr)


def bell(sr, f, d=1.5, vol=1.0):
    return modal([f, f * 2.0, f * 2.4, f * 3.0, f * 4.2], [1, 0.5, 0.35, 0.2, 0.1], [d * 0.5, d * 0.35, d * 0.25, d * 0.18, d * 0.1], d, sr) * vol


def brass(sr, f, d, vol=1.0):
    n = int(d * sr)
    t = np.arange(n) / sr
    vib = 1 + 0.004 * np.sin(2 * np.pi * 5.2 * t) * np.clip(t * 3, 0, 1)
    ph = np.cumsum(f * vib) / sr
    x = sum((1 / k) * np.sin(2 * np.pi * k * ph) for k in range(1, 9))
    br = np.clip(t / 0.08, 0, 1)
    x = filt(x, "lowpass", 1800, sr) * (0.5 + 0.5 * br)
    return x * env_adsr(n, sr, 0.05, d * 0.5, d * 0.2) * vol


def chord_sting(sr, notes, d, bells=True, brassy=True, rev=0.45):
    n = int((d + 1.5) * sr)
    x = np.zeros(n)
    for i, f in enumerate(notes):
        at = int(i * 0.09 * sr)
        if bells:
            place(x, bell(sr, f * 2, 1.6, 0.35), at)
        if brassy:
            place(x, brass(sr, f, d - i * 0.09, 0.3), at)
    return trim_tail(reverb(x, sr, wet=rev, dur=2.2, decay=0.6, bright=5000), sr)


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def fx_levelup(sr):
    return chord_sting(sr, [hz(62), hz(66), hz(69), hz(74)], 1.4)   # D major rising


def fx_quest_add(sr):
    return chord_sting(sr, [hz(57), hz(62), hz(64)], 0.9, brassy=False, rev=0.5)   # a short open question


def fx_quest(sr):
    return chord_sting(sr, [hz(55), hz(59), hz(62), hz(67)], 1.6)   # G major: done


def fx_gate_open(sr):
    d = 2.2
    n = int(d * sr)
    rum = filt(brown(n), "lowpass", 150, sr) * np.linspace(0.2, 1, n) ** 2 * 1.2
    tear = whoosh(sr, d, 120, 3000, True, 1.0) * 0.9
    eerie = tone(220, d, sr, glide=1.8) * np.linspace(0, 1, n) ** 2 * 0.15 + tone(233, d, sr, glide=1.8) * np.linspace(0, 1, n) ** 2 * 0.12
    x = rum + tear + eerie
    x[-int(0.4 * sr):] *= np.linspace(1, 0, int(0.4 * sr)) ** 0.5
    return reverb(x, sr, wet=0.45, dur=2.5, decay=0.8, bright=2500)


def fx_gate_close(sr):
    d = 1.6
    n = int(d * sr)
    suck = whoosh(sr, 1.0, 3000, 150, True, 1.0)   # rushes inward …
    x = np.zeros(n)
    place(x, suck * np.linspace(0.2, 1, len(suck)) ** 2, 0)
    b = tone(65, 0.6, sr, glide=0.5) * env_exp(int(0.6 * sr), sr, 0.002, 0.15) * 1.4   # … then shuts with a boom
    b += filt(white(len(b)), "lowpass", 400, sr) * env_exp(len(b), sr, 0.001, 0.05)
    place(x, b, int(0.95 * sr))
    return reverb(x, sr, wet=0.45, dur=2.0, decay=0.6, bright=2500)


def fx_gather_herb(sr):
    d = 0.45
    n = int(d * sr)
    x = bp(white(n), 1500, 7000, sr) * smooth_rand(n, sr, 50, 0, 1) ** 2 * np.sin(np.linspace(0, np.pi, n)) * 0.6
    place(x, crackle_burst(sr, 2.0) * 2, int(0.25 * sr))   # the stem snaps
    return fade(x, sr)


def fx_gather_ore(sr):
    d = 0.8
    n = int(d * sr)
    x = modal([1250, 1900, 3100], [1, 0.5, 0.3], [0.05, 0.035, 0.02], d, sr)   # pick on rock
    x += filt(white(n), "bandpass", [800, 5000], sr) * env_exp(n, sr, 0.0005, 0.015) * 1.2
    deb = np.zeros(n)
    for i in range(18):   # chips and gravel falling
        f = rng.uniform(1500, 4500)
        place(deb, modal([f], [1], [0.01], 0.03, sr), int(rng.uniform(0.06, 0.5) * sr), rng.uniform(0.05, 0.3))
    return reverb(soft(x + deb, 1.3), sr, wet=0.2, dur=0.7, decay=0.2)


def fx_camp(sr):
    d = 1.8
    n = int(d * sr)
    x = np.zeros(n)
    for i, at in enumerate((0.0, 0.22, 0.4)):   # logs knocked together
        f = rng.uniform(330, 480)
        place(x, modal([f, f * 2.6, f * 4.1], [1, 0.4, 0.2], [0.04, 0.03, 0.02], 0.2, sr), int(at * sr), 0.8)
    m = int(1.1 * sr)
    ign = whoosh(sr, 1.1, 200, 1500, True, 1.0) * 0.9   # the kindling catches
    cr = np.zeros(m)
    for i in range(25):
        place(cr, crackle_burst(sr), int(rng.uniform(0.3, 1.0) * m), rng.uniform(0.2, 0.8))
    place(x, ign + cr, int(0.65 * sr))
    return reverb(x, sr, wet=0.15, dur=0.7, decay=0.2)


def fx_eat(sr):
    d = 0.9
    n = int(d * sr)
    x = np.zeros(n)
    for at in (0.0, 0.3, 0.55):   # bites: crunchy little bursts
        m = int(0.12 * sr)
        b = np.zeros(m)
        for i in range(40):
            k = int(rng.uniform(0.0005, 0.002) * sr) + 4
            place(b, white(k) * np.linspace(1, 0, k), int(rng.beta(1.5, 3) * m), rng.uniform(0.2, 1))
        b = bp(b, 600, 4500, sr) + filt(b, "lowpass", 300, sr) * 0.5
        place(x, b, int(at * sr), rng.uniform(0.7, 1))
    return fade(x, sr)


def fx_drink(sr):
    d = 1.0
    n = int(d * sr)
    x = np.zeros(n)
    for i, at in enumerate((0.05, 0.38, 0.68)):   # gulps: a low hollow knock and a little bubble
        m = int(0.18 * sr)
        g = tone(rng.uniform(170, 220), 0.18, sr, glide=1.3) * env_exp(m, sr, 0.01, 0.04)
        g += filt(white(m), "lowpass", 600, sr) * env_exp(m, sr, 0.005, 0.03) * 0.4
        place(x, g, int(at * sr), 0.9)
        place(x, droplet(sr, rng.uniform(500, 900)) * 0.3, int((at + 0.1) * sr))
    return fade(x, sr)


# ---------------------------------------------------------------- [feelfx] menu sounds in the classic style (our own)
def fx_menu_open(sr):
    """a deep, soft "thum": a big menu opening (a heavy book or a wooden lid set down, felt more than heard)"""
    d = 0.9
    n = int(d * sr)
    x = tone(82, d, sr, glide=0.72) * env_exp(n, sr, 0.004, 0.11)
    x += 0.5 * tone(164, d, sr, glide=0.8) * env_exp(n, sr, 0.003, 0.06)
    x += 0.35 * filt(white(n), "lowpass", 260, sr) * env_exp(n, sr, 0.002, 0.03)
    x += 0.12 * modal([310, 480, 720], [1, 0.6, 0.3], [0.09, 0.06, 0.04], d, sr)   # the wooden body
    x += 0.05 * filt(white(n), "bandpass", [1500, 5000], sr) * env_adsr(n, sr, 0.06, 0.05, 0.08)   # a breath of air as it opens
    return reverb(soft(x, 1.2), sr, wet=0.3, dur=1.0, decay=0.25, bright=2500)


def fx_menu_close(sr):
    """the same lid, lighter, closing"""
    d = 0.5
    n = int(d * sr)
    x = 0.05 * filt(white(n), "bandpass", [1200, 4000], sr) * env_adsr(n, sr, 0.04, 0.02, 0.03)
    body = tone(104, d, sr, glide=0.75) * env_exp(n, sr, 0.003, 0.07) + 0.25 * filt(white(n), "lowpass", 320, sr) * env_exp(n, sr, 0.002, 0.02)
    place(x, body[: n - int(0.06 * sr)], int(0.06 * sr), 0.8)
    return reverb(x, sr, wet=0.25, dur=0.8, decay=0.18, bright=2500)


def fx_journal(sr):
    """a heavy vellum page turning: a soft lift, the leaf sweeping over, a papery settle"""
    d = 0.6
    x = paper(sr, d, 35, 700, 5500) * 0.8
    n = len(x)
    x += whoosh(sr, d, 500, 2200, True, 1.2) * 0.5
    x += filt(white(n), "lowpass", 400, sr) * env_exp(n, sr, 0.004, 0.03) * np.clip((np.arange(n) / sr - 0.42) * 50, 0, 1) * 0.3
    return fade(reverb(x, sr, wet=0.12, dur=0.5, decay=0.12), sr)


def fx_list(sr):
    """a gentle tick moving through a list: a small wooden tap, barely there"""
    d = 0.09
    n = int(d * sr)
    f = rng.uniform(1700, 2100)
    return modal([f, f * 1.62, f * 2.3], [1, 0.4, 0.2], [0.012, 0.008, 0.005], d, sr, strike=0.0005) + filt(white(n), "lowpass", 900, sr) * env_exp(n, sr, 0.0005, 0.004) * 0.4


def fx_unequip(sr):
    """taking something off: a short strap slide and a lower, duller clink set down"""
    d = 0.55
    n = int(d * sr)
    f = rng.uniform(700, 1000)
    x = np.zeros(n)
    place(x, modal([f, f * 1.5], [1, 0.4], [0.05, 0.03], 0.2, sr) * 0.4, 0)
    lt = leather(sr, 0.22, 0.55)
    place(x, lt[::-1].copy(), int(0.05 * sr))
    place(x, filt(white(int(0.15 * sr)), "lowpass", 380, sr) * env_exp(int(0.15 * sr), sr, 0.002, 0.025), int(0.3 * sr), 0.5)
    return reverb(x, sr, wet=0.12, dur=0.4, decay=0.1)


def fx_perk(sr):
    """a perk lighting up: a soft rising shimmer that lands on a clear, star-like chime"""
    d = 1.8
    n = int(d * sr)
    x = np.zeros(n)
    sw = filt(white(int(0.5 * sr)), "highpass", 5000, sr) * np.linspace(0, 1, int(0.5 * sr)) ** 2 * 0.15
    place(x, sw, 0)
    for i, m in enumerate((81, 88, 93)):   # A, E, A an octave up: open and bright
        place(x, bell(sr, hz(m), 1.3, 0.5 - i * 0.08), int((0.34 + i * 0.07) * sr))
    place(x, tone(hz(69), 1.2, sr, "tri") * env_exp(int(1.2 * sr), sr, 0.08, 0.35) * 0.12, int(0.4 * sr))
    return trim_tail(reverb(x, sr, wet=0.45, dur=2.0, decay=0.6, bright=7000), sr)


def gong(sr, f, d, vol=1.0):
    """a struck gong: inharmonic partials that bloom a little after the hit, a felt mallet thump"""
    n = int(d * sr)
    t = np.arange(n) / sr
    out = np.zeros(n)
    for k, (r, a, dec) in enumerate(((1, 1, 2.4), (1.48, 0.55, 1.8), (2.05, 0.4, 1.3), (2.61, 0.3, 1.0), (3.2, 0.22, 0.8), (4.3, 0.12, 0.5), (5.6, 0.06, 0.35))):
        bloom = 1 - 0.6 * np.exp(-t / (0.08 + 0.05 * k))   # the higher ones swell in
        wob = 1 + 0.0025 * np.sin(2 * np.pi * (0.7 + 0.3 * k) * t)
        out += a * np.sin(2 * np.pi * f * r * np.cumsum(wob) / sr + rng.random() * 6.28) * np.exp(-t / dec) * bloom
    out += filt(white(n), "lowpass", 180, sr) * env_exp(n, sr, 0.003, 0.03) * 1.2
    return out * vol


def fx_quest_start(sr):
    """a new quest: a low gong with a far horn call over it"""
    d = 3.4
    n = int(d * sr)
    x = gong(sr, 98, d, 0.8)
    place(x, brass(sr, hz(50), 1.1, 0.25), int(0.25 * sr))
    place(x, brass(sr, hz(57), 1.3, 0.22), int(0.8 * sr))
    return trim_tail(reverb(x, sr, wet=0.4, dur=2.6, decay=0.8, bright=3500), sr)


def fx_quest_done(sr):
    """a quest completed: a short brass fanfare (rise, answer, held open chord) with a drum under it"""
    d = 3.0
    n = int(d * sr)
    x = np.zeros(n)
    for at, m, ln, v in ((0.0, 50, 0.22, 0.35), (0.18, 57, 0.22, 0.35), (0.36, 62, 0.9, 0.4), (0.36, 57, 1.6, 0.25), (0.62, 66, 1.5, 0.3), (0.62, 50, 1.8, 0.28)):
        place(x, brass(sr, hz(m), ln, v), int(at * sr))
    for i, at in enumerate((0.0, 0.18, 0.36)):   # a drum on each step
        m = int(0.4 * sr)
        place(x, (tone(70, 0.4, sr, glide=0.6) * env_exp(m, sr, 0.002, 0.08) + filt(white(m), "lowpass", 400, sr) * env_exp(m, sr, 0.001, 0.02) * 0.4) * (0.5 + 0.25 * i), int(at * sr))
    place(x, bell(sr, hz(86), 1.4, 0.18), int(0.62 * sr))
    return trim_tail(reverb(x, sr, wet=0.38, dur=2.4, decay=0.7, bright=4500), sr)


def choir_note(sr, f, d, vowel=(700, 1150, 2600), vol=1.0, a=0.6):
    """a soft, wordless choir voice ("ah"): two detuned glottal buzzes through vowel bands"""
    n = int(d * sr)
    x = np.zeros(n)
    for det in (-0.004, 0.0035):
        x += glottal(np.full(n, f * (1 + det)), sr, jitter=0.003)
    v = formants(x, vowel, sr)
    return v * env_adsr(n, sr, a, d * 0.35, d * 0.25) * vol


def fx_levelup_swell(sr):
    """level up: a choir and strings swell from nothing into a wide chord, a ring of bells at the top"""
    d = 3.6
    n = int(d * sr)
    x = np.zeros(n)
    for m, v in ((50, 0.5), (57, 0.45), (62, 0.4), (66, 0.3), (69, 0.3)):
        place(x, choir_note(sr, hz(m), 2.6, vol=v, a=1.1), 0)
    swell = np.clip(np.arange(n) / sr / 1.2, 0, 1) ** 2
    x *= swell
    for i, m in enumerate((74, 78, 81, 86)):
        place(x, bell(sr, hz(m), 1.6, 0.22), int((1.15 + i * 0.06) * sr))
    place(x, gong(sr, 73, 2.2, 0.35), int(1.12 * sr))
    return trim_tail(reverb(x, sr, wet=0.5, dur=2.8, decay=0.9, bright=5000), sr)


# ---------------------------------------------------------------- [feelfx] voice-like barks: hums, grunts, breaths (no words)
VOWELS = {   # formant centres (Hz), adult male; women's are scaled up
    "m": (260, 1000, 2300), "a": (720, 1180, 2500), "u": (320, 820, 2250), "o": (540, 860, 2400),
    "e": (520, 1800, 2500), "uh": (620, 1180, 2400), "i": (290, 2200, 2950), "h": (650, 1300, 2600),
}


def glottal(f0, sr, jitter=0.012, tilt=1400):
    """a voice's buzz: a pulse train at f0 with a little wobble, its brightness tamed like a real throat"""
    n = len(f0)
    j = 1 + jitter * smooth_rand(n, sr, 30, -1, 1)
    ph = np.cumsum(f0 * j) / sr
    saw = 2 * (ph % 1.0) - 1
    x = -saw + 0.6 * np.sin(2 * np.pi * ph)
    return filt(x, "lowpass", tilt, sr, 1)


def formants(x, f, sr, scale=1.0, nasal=False):
    f1, f2, f3 = (v * scale for v in f)
    y = bp(x, f1 * 0.8, f1 * 1.25, sr) * 1.0 + bp(x, f2 * 0.88, f2 * 1.12, sr) * 0.45 + bp(x, f3 * 0.92, f3 * 1.08, sr) * 0.2
    if nasal:
        y = filt(x, "lowpass", 420 * scale, sr, 2) * 1.2 + y * 0.2
    return y


def syl(sr, d, f0a, f0b, vowel, sex, amp=1.0, breath=0.0, a=0.04, r=0.08, curve=1.0):
    """one wordless syllable: pitch glides f0a→f0b, a vowel (or a closed-mouth "m"), some breath"""
    n = int(d * sr)
    k = 1.75 if sex == "f" else 1.0
    fs = 1.17 if sex == "f" else 1.0
    t = np.linspace(0, 1, n) ** curve
    f0 = (f0a + (f0b - f0a) * t) * k
    src = glottal(f0, sr)
    v = formants(src, VOWELS[vowel], sr, fs, nasal=(vowel == "m"))
    if breath:
        v += breath * formants(white(n), VOWELS["h" if vowel == "m" else vowel], sr, fs) * 0.6
    e = env_adsr(n, sr, a, max(0.0, d - a - r * 2), r)
    return v * e * amp


def vox(sr, parts, gap=0.0, room=0.12):
    """string syllables together: parts = [(at_seconds, sound)]"""
    end = max(at + len(s) / sr for at, s in parts) + 0.3
    x = np.zeros(int(end * sr))
    for at, s in parts:
        place(x, s, int(at * sr))
    return trim_tail(reverb(x, sr, wet=room, dur=0.5, decay=0.12, bright=4000), sr)


def bark_greet(sex):
    def f(sr):   # a friendly "mm-hm!" — two hums, the second rising
        p = rng.uniform(0.92, 1.1)
        a = syl(sr, 0.16, 120 * p, 128 * p, "m", sex, 0.8)
        b = syl(sr, 0.26, 118 * p, 150 * p, rng.choice(["m", "uh"]), sex, 1.0, breath=0.05)
        return vox(sr, [(0, a), (0.2 + rng.uniform(0, 0.05), b)])
    return f


def bark_hm(sex):
    def f(sr):   # a merchant's or a guard's "hm?" — one hum that lifts at the end
        p = rng.uniform(0.92, 1.08)
        return vox(sr, [(0, syl(sr, 0.32, 112 * p, 150 * p, "m", sex, 1.0, curve=2.2))])
    return f


def bark_grumble(sex):
    def f(sr):   # an unfriendly "hmph" — a low hum that drops, a short nose breath
        p = rng.uniform(0.9, 1.05)
        a = syl(sr, 0.24, 108 * p, 86 * p, "m", sex, 1.0, breath=0.08, curve=0.6)
        n = int(0.12 * sr)
        h = filt(white(n), "bandpass", [900, 3000], sr) * env_exp(n, sr, 0.005, 0.03) * 0.25
        return vox(sr, [(0, a), (0.22, h)])
    return f


def bark_laugh(sex):
    def f(sr):   # a warm innkeeper's laugh: "ha-ha-ha" falling, breathy
        p = rng.uniform(0.92, 1.08)
        k = int(rng.integers(3, 5))
        parts = []
        for i in range(k):
            s = syl(sr, 0.13, (150 - i * 9) * p, (138 - i * 9) * p, "a", sex, 1.0 - i * 0.12, breath=0.35, a=0.012, r=0.03)
            hn = int(0.04 * sr)
            parts += [(i * 0.17, filt(white(hn), "bandpass", [700, 2600], sr) * np.hanning(hn) * 0.2), (i * 0.17 + 0.03, s)]
        return vox(sr, parts, room=0.2)
    return f


def bark_effort(sex):
    def f(sr):   # a fight effort: a short, pushed "hup!"/"hah!"
        p = rng.uniform(0.92, 1.12)
        v = rng.choice(["uh", "a", "e"])
        return vox(sr, [(0, syl(sr, 0.17, 165 * p, 135 * p, v, sex, 1.0, breath=0.45, a=0.01, r=0.035, curve=0.5))], room=0.06)
    return f


def bark_hurt(sex):
    def f(sr):   # hurt: a tight "ugh" with the breath knocked out
        p = rng.uniform(0.92, 1.1)
        a = syl(sr, 0.22, 175 * p, 120 * p, rng.choice(["uh", "u"]), sex, 1.0, breath=0.5, a=0.008, r=0.05, curve=0.4)
        return vox(sr, [(0, a)], room=0.06)
    return f


def bark_knock(sex):
    def f(sr):   # knocked down (never dead): a groan falling away and a tired breath out
        p = rng.uniform(0.92, 1.06)
        a = syl(sr, 0.5, 140 * p, 92 * p, "o", sex, 1.0, breath=0.4, a=0.03, r=0.12, curve=0.7)
        n = int(0.45 * sr)
        br = formants(white(n), VOWELS["h"], sr) * env_adsr(n, sr, 0.08, 0.15, 0.08) * 0.35
        return vox(sr, [(0, a), (0.55, br)], room=0.1)
    return f


FX = {
    "spell-fire": fx_spell_fire, "spell-frost": fx_spell_frost, "spell-shock": fx_spell_shock,
    "spell-ward": fx_spell_ward, "spell-summon": fx_spell_summon, "ember": fx_ember,
    "hit-crit": fx_hit_crit, "death-shatter": fx_death_shatter, "block": fx_block, "miss": fx_miss,
    "arrow": fx_arrow, "trap": fx_trap, "knockdown": fx_knockdown,
    "coin": (fx_coin, 3), "pickup": fx_pickup, "equip": (fx_equip, 2),
    "lockpick": (fx_lockpick, 3), "lockpick-break": fx_lockpick_break, "lock-open": fx_lock_open,
    "chest": fx_chest, "door": fx_door, "page": (fx_page, 2), "map": fx_map,
    "levelup": fx_levelup, "quest-add": fx_quest_add, "quest": fx_quest,
    "gate-open": fx_gate_open, "gate-close": fx_gate_close,
    "gather-herb": (fx_gather_herb, 2), "gather-ore": (fx_gather_ore, 2), "camp": fx_camp,
    "eat": fx_eat, "drink": fx_drink,
    # [feelfx] menu sounds and stings
    "menu-open": fx_menu_open, "menu-close": fx_menu_close, "journal": (fx_journal, 2), "list": (fx_list, 3), "unequip": (fx_unequip, 2),
    "perk": fx_perk, "quest-start": fx_quest_start, "quest-done": fx_quest_done, "levelup-swell": fx_levelup_swell,
    # [feelfx] barks (no words): -m / -f voices, the game shifts pitch a little per race
    **{f"bark-{k}-{sx}": (mk(sx), nvar) for k, mk, nvar in (("greet", bark_greet, 3), ("hm", bark_hm, 2), ("grumble", bark_grumble, 2),
       ("laugh", bark_laugh, 2), ("effort", bark_effort, 3), ("hurt", bark_hurt, 2), ("knock", bark_knock, 2)) for sx in ("m", "f")},
}
# ---------------------------------------------------------------- [mgcore] mini-game sounds (mgcore.js / mg_fight.js)
def fx_mg_ink(sr):
    """a rune stroke touching a guide point: a soft brushed glass tick, slightly different each time"""
    d = 0.35
    n = int(d * sr)
    f = rng.uniform(1500, 2300)
    x = modal([f, f * 2.01, f * 3.2], [1, 0.35, 0.12], [0.12, 0.07, 0.04], d, sr) * 0.6
    x += filt(white(n), "bandpass", [2500, 7000], sr) * env_exp(n, sr, 0.004, 0.02) * 0.25
    return reverb(x, sr, wet=0.35, dur=0.9, decay=0.3, bright=7000)


def fx_mg_rune(sr):
    """a rune completed: ink flares into light (a rising glassy shimmer over a warm hum)"""
    d = 1.3
    n = int(d * sr)
    t = np.arange(n) / sr
    hum = sum(a * np.sin(2 * np.pi * f * t) for f, a in ((hz(62), 0.5), (hz(69), 0.35), (hz(74), 0.25))) * env_adsr(n, sr, 0.05, 0.4, 0.4)
    shim = np.zeros(n)
    for i, m in enumerate((74, 78, 81, 86)):
        place(shim, modal([hz(m), hz(m) * 2.0], [1, 0.3], [0.35, 0.2], 0.6, sr) * 0.35, int((0.04 + i * 0.07) * sr))
    x = hum * 0.6 + shim
    place(x, whoosh(sr, 0.6, 400, 4000, True, 1.5) * 0.25, 0)
    return reverb(x, sr, wet=0.45, dur=1.8, decay=0.55, bright=8000)


def fx_mg_spark(sr):
    """sparks off steel: a hot metallic crackle"""
    d = 0.45
    n = int(d * sr)
    x = np.zeros(n)
    for i in range(18):
        f = rng.uniform(3000, 8000)
        place(x, modal([f], [1], [0.015], 0.04, sr), int(rng.beta(1.1, 3) * n * 0.8), rng.uniform(0.2, 0.7))
    x += filt(white(n), "highpass", 3500, sr) * env_exp(n, sr, 0.001, 0.03) * 0.5
    return reverb(x, sr, wet=0.2, dur=0.5, decay=0.15, bright=9000)


def fx_mg_parry(sr):
    """a shield taking a blow square: a heavy clang with a long ring"""
    d = 0.9
    n = int(d * sr)
    ring = modal([820, 1310, 1960, 2870, 3900], [1, 0.7, 0.45, 0.25, 0.12], [0.35, 0.25, 0.16, 0.1, 0.06], d, sr)
    thud = tone(95, d, sr, glide=0.5) * env_exp(n, sr, 0.001, 0.05) * 1.2
    slap = filt(white(n), "bandpass", [800, 5000], sr) * env_exp(n, sr, 0.0004, 0.008) * 1.2
    return reverb(soft(ring * 0.7 + thud + slap, 1.6), sr, wet=0.25, dur=1.0, decay=0.3)


def fx_mg_creak(sr):
    """a bow drawn: wood and string creak (slow stick-slip clicks through a woody body)"""
    d = 0.8
    n = int(d * sr)
    x = np.zeros(n)
    k = 0
    at = 0.0
    while at < d - 0.02:
        place(x, white(int(0.002 * sr)) * rng.uniform(0.4, 1.0), int(at * sr))
        at += rng.uniform(0.006, 0.016) * (1.0 + 0.6 * np.sin(k * 0.3))
        k += 1
    body = reson(x, rng.uniform(260, 330), 12, sr) * 0.8 + reson(x, rng.uniform(700, 900), 9, sr) * 0.4
    body *= env_adsr(n, sr, 0.15, 0.4, 0.2)
    return reverb(body, sr, wet=0.12, dur=0.4, decay=0.1)


def fx_mg_loose(sr):
    """an arrow let go: a sharp string twang and the hiss of its flight"""
    d = 0.7
    n = int(d * sr)
    f = rng.uniform(110, 135)
    t = np.arange(n) / sr
    string = sum((1 / k ** 1.1) * np.sin(2 * np.pi * f * k * t) for k in range(1, 10)) * np.exp(-t / 0.06)
    snap = filt(white(n), "highpass", 2000, sr) * env_exp(n, sr, 0.0003, 0.004) * 0.8
    fly = np.zeros(n)
    place(fly, whoosh(sr, 0.45, 1200, 5000, False, 3) * 0.8, int(0.02 * sr))
    return string * 0.6 + snap + fly


def fx_mg_slash(sr):
    """a blade cutting air close by: a fast, bright whoosh"""
    return whoosh(sr, 0.26, rng.uniform(500, 700), rng.uniform(3500, 4800), True, 2.8) * 1.3


def fx_mg_perfect(sr):
    """a Perfect: a short gold chime (open fifth and octave)"""
    return chord_sting(sr, [hz(69), hz(76), hz(81)], 0.8, brassy=False, rev=0.45)


def fx_mg_tick(sr):
    """a key prompt answered (PC) or a step done: a small wooden tock"""
    d = 0.12
    return modal([rng.uniform(900, 1100), 2300], [1, 0.3], [0.025, 0.012], d, sr) * 0.8


FX.update({
    "mg-ink": (fx_mg_ink, 3), "mg-rune": fx_mg_rune, "mg-spark": (fx_mg_spark, 2), "mg-parry": fx_mg_parry,
    "mg-creak": fx_mg_creak, "mg-loose": fx_mg_loose, "mg-slash": (fx_mg_slash, 2), "mg-perfect": fx_mg_perfect, "mg-tick": fx_mg_tick,
})


# ---------------------------------------------------------------- [mgcraft] crafting mini-game sounds (mg_craft.js / mg_craftview.js)
def fx_mg_bellows(sr):
    """a push of the bellows: a leathery wheeze of air into the coals and a soft roar of the fire"""
    d = 0.8
    n = int(d * sr)
    air = filt(pink(n), "bandpass", [300, 2400], sr) * env_adsr(n, sr, 0.12, 0.25, 0.4)
    roar = filt(brown(n), "lowpass", 260, sr) * env_adsr(n, sr, 0.2, 0.3, 0.3) * 1.4
    creak = reson(white(n) * env_exp(n, sr, 0.002, 0.03), rng.uniform(380, 460), 14, sr) * 0.25
    return reverb(air * 0.8 + roar + creak, sr, wet=0.18, dur=0.8, decay=0.25)


def fx_mg_anvil(sr):
    """a hammer on hot metal over the anvil: a bright ring with a dull thump"""
    d = 0.9
    n = int(d * sr)
    f = rng.uniform(1150, 1350)
    ring = modal([f, f * 2.76, f * 5.4, f * 8.9], [1, 0.55, 0.3, 0.12], [0.5, 0.3, 0.15, 0.08], d, sr)
    thump = tone(rng.uniform(85, 105), d, sr, glide=0.6) * env_exp(n, sr, 0.001, 0.06)
    hiss = filt(white(n), "highpass", 4000, sr) * env_exp(n, sr, 0.0005, 0.02) * 0.4
    return reverb(soft(ring * 0.55 + thump + hiss, 1.4), sr, wet=0.22, dur=1.0, decay=0.3)


def fx_mg_fold(sr):
    """the bar folded over and hammered flat: a heavy dull clank"""
    d = 0.6
    n = int(d * sr)
    ring = modal([620, 1490, 2380], [1, 0.4, 0.2], [0.18, 0.1, 0.05], d, sr)
    thud = tone(70, d, sr, glide=0.5) * env_exp(n, sr, 0.001, 0.09) * 1.4
    return reverb(soft(ring * 0.5 + thud, 1.6), sr, wet=0.2, dur=0.7, decay=0.25)


def fx_mg_hiss(sr):
    """hot steel into water: a burst of steam and a long fizz"""
    d = 1.4
    n = int(d * sr)
    burst = filt(white(n), "bandpass", [1800, 9000], sr) * env_adsr(n, sr, 0.01, 0.15, 1.1)
    bub = np.zeros(n)
    for _ in range(26):
        place(bub, modal([rng.uniform(500, 1600)], [1], [0.02], 0.05, sr), int(rng.uniform(0.02, 0.9) * n), rng.uniform(0.1, 0.35))
    return reverb(burst * 0.7 + bub, sr, wet=0.25, dur=1.2, decay=0.35)


def fx_mg_skim(sr):
    """the skimmer dragged through molten metal: a thick slosh"""
    d = 0.5
    n = int(d * sr)
    x = filt(brown(n), "bandpass", [120, 900], sr) * env_adsr(n, sr, 0.05, 0.15, 0.25) * 1.6
    x += reson(white(n) * env_exp(n, sr, 0.003, 0.05), rng.uniform(600, 800), 6, sr) * 0.2
    return reverb(x, sr, wet=0.15, dur=0.5, decay=0.2)


def fx_mg_drip(sr):
    """a single drop into a flask: a small glassy plink"""
    d = 0.35
    f = rng.uniform(1100, 1700)
    n = int(d * sr)
    t = np.arange(n) / sr
    x = np.sin(2 * np.pi * (f + 900 * np.exp(-t / 0.012)) * t) * np.exp(-t / 0.05)
    return reverb(x * 0.7, sr, wet=0.35, dur=0.6, decay=0.3, bright=8000)


def fx_mg_cut(sr):
    """a knife through leather: a short, dry rasp"""
    d = 0.18
    n = int(d * sr)
    return filt(white(n), "bandpass", [rng.uniform(1500, 2200), 6500], sr) * env_adsr(n, sr, 0.01, 0.05, 0.1) * 0.9


def fx_mg_chisel(sr):
    """a chisel biting stone (or a gem's facet): a hard tick and a scatter of chips"""
    d = 0.4
    n = int(d * sr)
    x = modal([rng.uniform(2200, 2800), 4300], [1, 0.4], [0.03, 0.015], d, sr)
    for _ in range(7):
        place(x, filt(white(int(0.004 * sr)), "highpass", 3000, sr) * 0.3, int(rng.uniform(0.02, 0.25) * sr))
    return reverb(x, sr, wet=0.2, dur=0.5, decay=0.2)


def fx_mg_pour(sr):
    """powder tipped into a flask of water: a soft pour and swirl"""
    d = 0.9
    n = int(d * sr)
    x = filt(pink(n), "bandpass", [500, 3500], sr) * env_adsr(n, sr, 0.08, 0.4, 0.4)
    return reverb(x * 0.7, sr, wet=0.25, dur=0.8, decay=0.3)


def fx_mg_grind(sr):
    """the pestle round the mortar: stone on stone with grit"""
    d = 0.6
    n = int(d * sr)
    x = filt(white(n), "bandpass", [600, 3000], sr) * (0.6 + 0.4 * np.sin(np.arange(n) / sr * 2 * np.pi * 9)) * env_adsr(n, sr, 0.06, 0.3, 0.2)
    return reverb(x * 0.6, sr, wet=0.12, dur=0.4, decay=0.15)


def fx_mg_chime(sr):
    """the last lump gone: a small clear chime"""
    return chord_sting(sr, [hz(79), hz(86)], 0.6, brassy=False, rev=0.4)


def fx_mg_bubble(sr):
    """an ingredient that settles: a soft bloop and rising bubbles"""
    d = 0.8
    n = int(d * sr)
    x = np.zeros(n)
    for i in range(6):
        f = rng.uniform(300, 700) * (1 + i * 0.15)
        m = int(0.12 * sr)
        t = np.arange(m) / sr
        place(x, np.sin(2 * np.pi * f * (1 + 2.5 * t) * t) * np.exp(-t / 0.04), int((0.02 + i * 0.09) * sr), 0.5)
    return reverb(x, sr, wet=0.3, dur=0.8, decay=0.3)


def fx_mg_hum(sr):
    """soul light poured into a glyph: a warm rising hum"""
    d = 0.7
    n = int(d * sr)
    t = np.arange(n) / sr
    f = rng.uniform(210, 250)
    x = sum(a * np.sin(2 * np.pi * f * k * (1 + 0.12 * t) * t) for k, a in ((1, 0.6), (2, 0.3), (3, 0.15))) * env_adsr(n, sr, 0.06, 0.25, 0.35)
    return reverb(x * 0.6, sr, wet=0.4, dur=1.2, decay=0.4, bright=6000)


def fx_mg_whet(sr):
    """a whetstone pass along an edge: a bright metallic shhhing"""
    d = 0.5
    n = int(d * sr)
    x = filt(white(n), "bandpass", [3000, 9000], sr) * env_adsr(n, sr, 0.04, 0.25, 0.2)
    x += modal([rng.uniform(3200, 3800)], [1], [0.2], d, sr) * 0.12
    return reverb(x * 0.7, sr, wet=0.15, dur=0.5, decay=0.2)


FX.update({
    "mg-bellows": (fx_mg_bellows, 2), "mg-anvil": (fx_mg_anvil, 3), "mg-fold": fx_mg_fold, "mg-hiss": fx_mg_hiss, "mg-skim": (fx_mg_skim, 2),
    "mg-drip": (fx_mg_drip, 3), "mg-cut": (fx_mg_cut, 2), "mg-chisel": (fx_mg_chisel, 3), "mg-pour": fx_mg_pour, "mg-grind": (fx_mg_grind, 2),
    "mg-chime": fx_mg_chime, "mg-bubble": fx_mg_bubble, "mg-hum": (fx_mg_hum, 2), "mg-whet": (fx_mg_whet, 2),
})


STEPS = {"snow": step_snow, "grass": step_grass, "stone": step_stone, "marsh": step_marsh, "hoof": step_hoof}
EVENTS = {"thunder": (thunder, 3), "owl": (lambda sr: fade(reverb(owl_hoot(sr), sr, 0.45, 2.0, 0.6, 2500), sr, 0.002, 0.2), 1)}


# ---------------------------------------------------------------- output
def encode(x, sr, path, kbps):
    x = np.clip(x, -1, 1)
    pcm = (x * 32767).astype("<i2").tobytes()
    cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "s16le", "-ar", str(sr), "-ac", "1", "-i", "pipe:0",
           "-c:a", "libmp3lame", "-b:a", f"{kbps}k", "-ar", str(sr), "-ac", "1", "-map_metadata", "-1", "-id3v2_version", "0", "-write_xing", "1", path]
    subprocess.run(cmd, input=pcm, check=True)


def write_wav(x, sr, path):
    from scipy.io import wavfile
    wavfile.write(path, sr, (np.clip(x, -1, 1) * 32767).astype(np.int16))


def build(only=None, wav_dir=None, out_dir=GAME):
    made = []

    def out(name, x, sr, kbps):
        if only and only not in name:
            return
        path = os.path.join(out_dir, name + ".mp3")
        encode(x, sr, path, kbps)
        if wav_dir:
            write_wav(x, sr, os.path.join(wav_dir, name + ".wav"))
        made.append(name + ".mp3")

    for name, fn in BEDS.items():
        if only and only not in "amb-bed-" + name:
            continue
        seed("bed:" + name)
        x = fn(SR_BED)
        x = filt(x, "highpass", 35, SR_BED)
        x = make_loop(x, SR_BED, LOOP, XF)
        out("amb-bed-" + name, norm_rms(x, BED_RMS_DB), SR_BED, BED_KBPS)
    for name, (fn, k) in EVENTS.items():
        for i in range(k):
            nm = f"amb-{name}-{i + 1}" if k > 1 else f"amb-{name}"
            if only and only not in nm:
                continue
            seed("ev:" + nm)
            out(nm, norm_peak(fn(SR_BED), -3), SR_BED, BED_KBPS)
    for g, fn in STEPS.items():
        for i in range(3):
            nm = f"amb-step-{g}-{i + 1}"
            if only and only not in nm:
                continue
            seed("step:" + nm)
            out(nm, norm_peak(fn(SR_FX), -3), SR_FX, FX_KBPS)
    for name, spec in FX.items():
        fn, k = spec if isinstance(spec, tuple) else (spec, 1)
        for i in range(k):
            nm = f"sfx-{name}-{i + 1}" if k > 1 else f"sfx-{name}"
            if only and only not in nm:
                continue
            seed("fx:" + nm)
            x = trim_tail(fn(SR_FX), SR_FX)
            out(nm, norm_peak(fade(x, SR_FX, 0.001, 0.02), FX_PEAK.get(name, FX_PEAK_DB)), SR_FX, FX_KBPS)
    return made


def all_names():
    names = ["amb-bed-" + n + ".mp3" for n in BEDS]
    for name, (fn, k) in EVENTS.items():
        names += [f"amb-{name}-{i + 1}.mp3" for i in range(k)] if k > 1 else [f"amb-{name}.mp3"]
    names += [f"amb-step-{g}-{i + 1}.mp3" for g in STEPS for i in range(3)]
    for name, spec in FX.items():
        k = spec[1] if isinstance(spec, tuple) else 1
        names += [f"sfx-{name}-{i + 1}.mp3" for i in range(k)] if k > 1 else [f"sfx-{name}.mp3"]
    return names


def update_audio_json():
    """same format as scripts/gen_audio.mjs: every sfx-/amb-/mus- file in game/, sorted, one line; plus our own list"""
    names = sorted(f for f in os.listdir(GAME) if __import__("re").match(r"^(sfx|amb|mus)-[a-z0-9-]+\.(mp3|ogg|m4a)$", f))
    with open(os.path.join(GAME, "audio.json"), "w") as f:
        f.write(json.dumps(names, separators=(",", ":")) + "\n")
    with open(os.path.join(ROOT, "tools", "sfxpack.json"), "w") as f:   # which files are ours (tests/test_sfx.js checks them)
        f.write(json.dumps(all_names(), indent=0) + "\n")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--only")
    ap.add_argument("--wav")
    ap.add_argument("--out", default=GAME)
    ap.add_argument("--list", action="store_true", help="only rewrite game/audio.json and tools/sfxpack.json")
    a = ap.parse_args()
    if a.list:
        update_audio_json()
        sys.exit(0)
    if a.wav:
        os.makedirs(a.wav, exist_ok=True)
    made = build(a.only, a.wav, a.out)
    if not a.only and a.out == GAME:
        update_audio_json()
    tot = 0
    for f in made:
        s = os.path.getsize(os.path.join(a.out, f))
        tot += s
        print(f"{s / 1024:7.1f} KB  {f}")
    print(f"{len(made)} files, {tot / 1024 / 1024:.2f} MB")
