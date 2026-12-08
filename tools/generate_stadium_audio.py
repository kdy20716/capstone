"""
VR 테니스 경기장 오디오 생성기 (오리지널 합성음)

- 경기장 BGM: 140BPM 오리지널 곡 (브라스 멜로디 + 드럼 + 베이스 + 관중 박수 + 호루라기), 32마디 무한 루프
- 효과음: 호루라기(짧게/길게/3연속), 관중 함성, 박수, "오~"(파워샷), "아~"(실점), 관중 웅성거림 루프, 승리 팡파르

외부 샘플 없이 numpy로만 합성하므로 저작권 문제가 없습니다.
실행:  python -I tools/generate_stadium_audio.py Assets/Resources/StadiumAudio
"""
import os
import sys
import wave

import numpy as np

SR = 44100
rng = np.random.default_rng(20261208)


# ----------------------------------------------------------------------------- 유틸
def write_wav(path, data, peak=0.89):
    if data.ndim == 1:
        data = np.stack([data, data], axis=1)
    m = np.max(np.abs(data))
    if m > 0:
        data = data / m * peak
    pcm = (np.clip(data, -1, 1) * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f"  wrote {os.path.basename(path)}  {len(data) / SR:.2f}s")


def secs(n):
    return np.arange(n) / SR


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12.0)


def fft_filter(x, lo=None, hi=None):
    """버터워스 2차 크기 응답을 FFT 영역에서 적용 (위상 0)."""
    n = len(x)
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    f[0] = 1e-3
    g = np.ones_like(f)
    if lo:
        g /= np.sqrt(1 + (lo / f) ** 4)
    if hi:
        g /= np.sqrt(1 + (f / hi) ** 4)
    return np.fft.irfft(X * g, n)


def formant_filter(x, formants):
    n = len(x)
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    g = np.zeros_like(f)
    for fc, bw, gain in formants:
        g += gain / (1 + ((f - fc) / (bw / 2)) ** 2)
    return np.fft.irfft(X * g, n)


def fft_convolve(a, b):
    n = len(a) + len(b) - 1
    size = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(a, size) * np.fft.rfft(b, size), size)[:n]


def reverb(stereo, seconds=1.3, decay=0.38, mix=0.22):
    n = int(seconds * SR)
    t = secs(n)
    out = np.zeros((len(stereo) + n - 1, 2))
    for ch in range(2):
        ir = rng.standard_normal(n) * np.exp(-t / decay)
        ir = fft_filter(ir, lo=200, hi=6000)
        ir[: int(0.012 * SR)] = 0  # pre-delay
        ir /= np.sqrt(np.sum(ir ** 2))
        out[:, ch] = fft_convolve(stereo[:, ch], ir) * mix
    out[: len(stereo)] += stereo
    return out


def place(buf, sig, start, gain=1.0, pan=0.0):
    """buf (n,2)에 모노/스테레오 신호를 start초 위치에 더함 (등파워 팬)."""
    i = int(round(start * SR))
    if i >= len(buf):
        return
    if sig.ndim == 1:
        a = np.cos((pan + 1) * np.pi / 4)
        b = np.sin((pan + 1) * np.pi / 4)
        sig = np.stack([sig * a, sig * b], axis=1)
    j = min(len(buf), i + len(sig))
    buf[i:j] += sig[: j - i] * gain


def fade(sig, a=0.005, r=0.03):
    n = len(sig)
    env = np.ones(n)
    na, nr = min(n, int(a * SR)), min(n, int(r * SR))
    if na > 0:
        env[:na] = np.linspace(0, 1, na)
    if nr > 0:
        env[n - nr:] *= np.linspace(1, 0, nr)
    return sig * env


# ----------------------------------------------------------------------------- 악기
def brass(freq, dur, bright=1.0):
    n = int(dur * SR)
    t = secs(n)
    vib = 1 + 0.005 * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - 0.12) / 0.25, 0, 1)
    ph = 2 * np.pi * np.cumsum(freq * vib) / SR
    b = (0.5 + 0.35 * np.exp(-t / 0.07)) * bright
    out = np.zeros(n)
    K = int(min(28, 11000 / freq))
    bk = np.ones(n)
    for k in range(1, K + 1):
        out += (1.0 / k) * bk * np.sin(k * ph)
        bk = bk * b
    env = np.clip(t / 0.03, 0, 1) * (0.82 + 0.18 * np.exp(-t / 0.12))
    return fade(out * env, 0.003, min(0.06, dur * 0.3))


def saw_pad(freq, dur):
    n = int(dur * SR)
    t = secs(n)
    out = np.zeros(n)
    for det in (-0.006, 0.0, 0.007):
        ph = 2 * np.pi * np.cumsum(np.full(n, freq * (1 + det))) / SR
        K = int(min(18, 8000 / freq))
        for k in range(1, K + 1):
            out += (1.0 / k ** 1.4) * np.sin(k * ph + det * 100 * k)
    env = np.clip(t / 0.18, 0, 1)
    return fade(out * env / 3, 0.01, min(0.25, dur * 0.4))


def bass(freq, dur):
    n = int(dur * SR)
    t = secs(n)
    ph = 2 * np.pi * freq * t
    out = sum((1.0 / k ** 1.25) * np.sin(k * ph) for k in range(1, 10))
    env = 0.35 + 0.65 * np.exp(-t / 0.16)
    return fade(out * env, 0.002, 0.02)


def kick():
    n = int(0.38 * SR)
    t = secs(n)
    f = 46 + 120 * np.exp(-t / 0.032)
    out = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.2)
    click = rng.standard_normal(n) * np.exp(-t / 0.002) * 0.3
    return out + fft_filter(click, hi=5000)


def snare():
    n = int(0.3 * SR)
    t = secs(n)
    tone = np.sin(2 * np.pi * 185 * t) * np.exp(-t / 0.05) * 0.55
    noise = fft_filter(rng.standard_normal(n), lo=1400, hi=9000) * np.exp(-t / 0.11)
    return tone + noise * 0.9


def clap_one(seed_off=0):
    n = int(0.25 * SR)
    t = secs(n)
    noise = fft_filter(rng.standard_normal(n), lo=900, hi=2800)
    env = np.zeros(n)
    for k, off in enumerate((0.0, 0.011, 0.022)):
        tt = t - off
        env += np.where(tt >= 0, np.exp(-np.maximum(tt, 0) / 0.006), 0) * (0.8 if k < 2 else 1.0)
    tt = t - 0.03
    env += np.where(tt >= 0, np.exp(-np.maximum(tt, 0) / 0.07), 0) * 0.55
    return noise * env


def hat(open_=False):
    n = int((0.25 if open_ else 0.07) * SR)
    t = secs(n)
    return fft_filter(rng.standard_normal(n), lo=7500) * np.exp(-t / (0.12 if open_ else 0.022))


def crash():
    n = int(2.2 * SR)
    t = secs(n)
    noise = fft_filter(rng.standard_normal(n), lo=3500, hi=14000)
    metal = sum(np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) for f in rng.uniform(3000, 9000, 14)) * 0.08
    return (noise + metal) * np.exp(-t / 0.75) * np.clip(t / 0.002, 0, 1)


def tom(f0=140):
    n = int(0.45 * SR)
    t = secs(n)
    f = f0 * (0.75 + 0.25 * np.exp(-t / 0.05))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.22)


def crowd_clap(n_people=28, width=0.9):
    """관중 여러 명이 동시에 치는 박수 한 번 (스테레오)."""
    n = int(0.35 * SR)
    out = np.zeros((n, 2))
    for _ in range(n_people):
        c = clap_one()
        c = fft_filter(c, lo=rng.uniform(600, 1100), hi=rng.uniform(2200, 4000))
        place(out, c[: n], rng.uniform(0, 0.028), rng.uniform(0.4, 1.0), rng.uniform(-width, width))
    return out


def whistle(dur, base=3150.0, trill_hz=27.0):
    """심판 호루라기: 고음 + 구슬 떨림(빠른 FM/AM) + 바람 소리."""
    n = int(dur * SR)
    t = secs(n)
    trill = np.sin(2 * np.pi * trill_hz * t + rng.uniform(0, 6))
    f = base + 150 * trill + 50 * np.sin(2 * np.pi * 4.5 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = (np.sin(ph) + 0.22 * np.sin(2 * ph) + 0.06 * np.sin(3 * ph)) * (0.72 + 0.28 * np.abs(trill))
    breath = fft_filter(rng.standard_normal(n), lo=2200, hi=5500) * 0.18
    out = tone + breath
    env = np.clip(t / 0.012, 0, 1) * np.clip((dur - t) / 0.05, 0, 1)
    return out * env


# ----------------------------------------------------------------------------- 관중 목소리
VOWELS = {
    "ah": [(800, 120, 1.0), (1200, 140, 0.6), (2600, 220, 0.25)],
    "eh": [(550, 100, 1.0), (1800, 160, 0.5), (2550, 220, 0.25)],
    "oo": [(330, 80, 1.0), (870, 120, 0.35), (2250, 220, 0.1)],
    "aw": [(570, 100, 1.0), (840, 120, 0.55), (2410, 220, 0.15)],
    "yeah": [(650, 110, 1.0), (1700, 160, 0.55), (2600, 220, 0.25)],
}


def crowd_voices(dur, nvoices, vowel, glide=1.0, onset_spread=0.25, syllable_rate=None, env=None):
    n = int(dur * SR)
    t = secs(n)
    out = np.zeros(n)
    for _ in range(nvoices):
        female = rng.random() < 0.45
        f0 = rng.uniform(190, 290) if female else rng.uniform(100, 160)
        start = rng.uniform(0, onset_spread)
        g = 1 + (glide - 1) * np.clip(t / dur, 0, 1) ** 0.7
        jitter = 1 + 0.025 * np.sin(2 * np.pi * rng.uniform(4, 6.5) * t + rng.uniform(0, 6))
        f = f0 * g * jitter
        ph = np.cumsum(f) / SR
        saw = 2 * (ph % 1.0) - 1
        amp = np.clip((t - start) / rng.uniform(0.05, 0.25), 0, 1) * rng.uniform(0.4, 1.0)
        if syllable_rate:
            r = rng.uniform(*syllable_rate)
            amp *= np.clip(0.5 + 0.8 * np.sin(2 * np.pi * r * t + rng.uniform(0, 6)), 0, 1)
        out += saw * amp
    out = formant_filter(out, VOWELS[vowel])
    breath = formant_filter(rng.standard_normal(n), VOWELS[vowel]) * 0.35 * np.sqrt(nvoices)
    out = (out + breath) / np.sqrt(nvoices)
    if env is not None:
        out *= env
    return out


def crowd_roar(dur, env):
    n = int(dur * SR)
    noise = fft_filter(rng.standard_normal(n), lo=250, hi=3200)
    return noise * env


def to_stereo_wide(mono_a, mono_b):
    return np.stack([mono_a, mono_b], axis=1)


# ----------------------------------------------------------------------------- BGM v2 (스타디움 배틀 스타일)
# 장르 관습만 참고한 오리지널 곡: 빠른 템포, 16분 현악 오스티나토, 영웅적인 브라스 리드,
# 타이코/팀파니, 관중 구호("Hey!") + 발구르기. (특정 곡의 멜로디·편곡은 사용하지 않음)
BPM2 = 150
BEAT2 = 60.0 / BPM2
BAR2 = BEAT2 * 4

CHORDS2 = {
    "Dm": (38, [62, 65, 69]),
    "Bb": (34, [62, 65, 70]),
    "C": (36, [64, 67, 72]),
    "A": (33, [61, 64, 69]),
    "Gm": (31, [62, 67, 70]),
    "Am": (33, [60, 64, 69]),
}
INTRO2 = ["Dm", "Dm", "Bb", "A"]
SA2 = ["Dm", "Bb", "C", "Dm", "Dm", "Bb", "Gm", "A"]
SB2 = ["Gm", "Gm", "Dm", "Dm", "Bb", "C", "A", "A"]
SC2 = ["Bb", "C", "Am", "Dm", "Gm", "A", "Dm", "Dm"]
BRIDGE2 = ["Dm", "Bb", "C", "A"]
PROG2 = INTRO2 + SA2 + SB2 + SC2 + BRIDGE2  # 32마디
SEC2 = ["I"] * 4 + ["A"] * 8 + ["B"] * 8 + ["C"] * 8 + ["R"] * 4

MEL2_A = [
    [(0, 1, 74), (1, .5, 72), (1.5, .5, 74), (2, 1, 77), (3, 1, 81)],
    [(0, 1.5, 82), (1.5, .5, 81), (2, 1, 77), (3, 1, 74)],
    [(0, .5, 76), (.5, .5, 77), (1, 1, 79), (2, .5, 84), (2.5, 1.5, 79)],
    [(0, 3, 81), (3, .5, 77), (3.5, .5, 79)],
    [(0, 1, 81), (1, .5, 79), (1.5, .5, 81), (2, 1, 86), (3, 1, 84)],
    [(0, 1.5, 82), (1.5, .5, 84), (2, 1, 86), (3, 1, 82)],
    [(0, 1, 79), (1, 1, 82), (2, 1, 86), (3, 1, 84)],
    [(0, 2, 85), (2, .5, 81), (2.5, .5, 79), (3, 1, 76)],
]
MEL2_B = [
    [(0, 1.5, 79), (1.5, .5, 82), (2, 2, 86)],
    [(0, 1, 84), (1, 1, 82), (2, 2, 79)],
    [(0, 1.5, 77), (1.5, .5, 81), (2, 2, 86)],
    [(0, 1, 84), (1, 1, 81), (2, 2, 77)],
    [(0, 1, 77), (1, 1, 79), (2, 1, 82), (3, 1, 86)],
    [(0, 1, 84), (1, 1, 86), (2, 1, 88), (3, 1, 91)],
    [(0, 4, 88)],
    [(0, 2, 88), (2, .5, 85), (2.5, .5, 88), (3, 1, 85)],
]
MEL2_C = [
    [(0, 1, 86), (1, .5, 84), (1.5, .5, 86), (2, 1, 89), (3, 1, 86)],
    [(0, 1.5, 88), (1.5, .5, 86), (2, 1, 84), (3, 1, 79)],
    [(0, 1, 81), (1, 1, 84), (2, 1, 88), (3, .5, 86), (3.5, .5, 84)],
    [(0, 3, 86), (3, 1, 81)],
    [(0, 1, 82), (1, .5, 84), (1.5, .5, 86), (2, 1, 91), (3, 1, 89)],
    [(0, 1.5, 88), (1.5, .5, 85), (2, 1, 81), (3, 1, 85)],
    [(0, 1, 86), (1, 1, 89), (2, 1, 93), (3, 1, 91)],
    [(0, 3, 86)],
]
MELODY2 = [[]] * 4 + MEL2_A + MEL2_B + MEL2_C + [[]] * 4


def string_stac(freq, dur):
    """스타카토 현악 (디튠 톱니파 3겹 + 짧은 감쇠)."""
    n = int(dur * SR)
    t = secs(n)
    out = np.zeros(n)
    K = int(min(24, 5500 / freq))
    for det in (-0.004, 0.0, 0.005):
        ph = 2 * np.pi * freq * (1 + det) * t + det * 300
        for k in range(1, K + 1):
            out += (1.0 / k) * np.sin(k * ph) * (0.93 ** k)
    env = np.clip(t / 0.006, 0, 1) * np.exp(-t / 0.075)
    return fade(out * env / 3, 0.002, 0.015)


def taiko(f0=78, dur=0.9):
    n = int(dur * SR)
    t = secs(n)
    f = f0 * (0.8 + 0.45 * np.exp(-t / 0.035))
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.32)
    slap = fft_filter(rng.standard_normal(n), lo=150, hi=1800) * np.exp(-t / 0.018) * 0.5
    return body + slap


def crowd_stomp(n_people=24):
    n = int(0.4 * SR)
    out = np.zeros((n, 2))
    for _ in range(n_people):
        tt = secs(n)
        f = rng.uniform(55, 85) * (1 + 0.6 * np.exp(-tt / 0.02))
        thud = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.09)
        thud += fft_filter(rng.standard_normal(n), lo=80, hi=900) * np.exp(-tt / 0.03) * 0.6
        place(out, thud, rng.uniform(0, 0.03), rng.uniform(0.4, 1.0), rng.uniform(-0.9, 0.9))
    return out


def crowd_hey(n_people=44):
    """관중이 박자에 맞춰 외치는 짧은 구호 "Hey!" (스테레오)."""
    dur = 0.42
    n = int(dur * SR)
    out = np.zeros((n, 2))
    for ch in range(2):
        t = secs(n)
        env = np.clip(t / 0.02, 0, 1) * np.exp(-np.maximum(t - 0.05, 0) / 0.11)
        v = crowd_voices(dur, n_people // 2, "eh", glide=0.86, onset_spread=0.035, env=env)
        out[:, ch] = v
    return out


def make_bgm():
    """v3: 잔잔하지만 긴장감 있게 - 낮은 다이내믹에서 시작해 C 구간에서 폭발, 다시 가라앉으며 루프."""
    nbars = len(PROG2)
    loop_len = nbars * BAR2
    tail = 3.0
    n = int((loop_len + tail) * SR)
    dry = np.zeros((n, 2))
    strings = np.zeros((n, 2))
    drums = np.zeros((n, 2))
    crowd = np.zeros((n, 2))

    k_s, sn_s, hc_s, cr_s = kick(), snare(), hat(False), crash()
    tk_lo, tk_hi = taiko(66, 1.1), taiko(92, 0.8)
    timp = tom(88)
    stomp = crowd_stomp()
    heys = [crowd_hey() for _ in range(2)]

    for bar, chord in enumerate(PROG2):
        t0 = bar * BAR2
        sec = SEC2[bar]
        root, tones = CHORDS2[chord]
        sec_bar = bar - {"I": 0, "A": 4, "B": 12, "C": 20, "R": 28}[sec]
        sec_len = {"I": 4, "A": 8, "B": 8, "C": 8, "R": 4}[sec]
        last = sec_bar == sec_len - 1
        # 섹션 안에서 서서히 커지는 다이내믹 (0.0 ~ 1.0)
        ramp = sec_bar / max(1, sec_len - 1)
        third = 3 if chord.endswith("m") else 4

        # --- 현악 오스티나토: I/A 는 8분(잔잔), B/C/R 은 16분(박진감)
        if sec in ("I", "A"):
            pat = [0, 7, 12, 7, 0, 7, 12, third + 12]
            step = 0.5
            g = 0.10 + 0.04 * (ramp if sec == "A" else 0)
        else:
            pat = [0, 0, 7, 0, 12, 0, 7, 0, 0, 0, 7, 0, 12, 7, third, 7]
            step = 0.25
            g = {"B": 0.11 + 0.04 * ramp, "C": 0.16, "R": 0.13 - 0.03 * ramp}[sec]
        for i, iv in enumerate(pat):
            m = root + 24 + iv
            acc = 1.0 if (i * step) % 1 == 0 else 0.65
            place(strings, string_stac(mtof(m), BEAT2 * step * 0.95), t0 + i * step * BEAT2, g * acc, -0.3)
            if sec == "C":
                place(strings, string_stac(mtof(m + 12), BEAT2 * step * 0.95), t0 + i * step * BEAT2, 0.06 * acc, 0.35)

        # --- 패드: 전 구간 따뜻한 화성 (잔잔함)
        pad_g = {"I": 0.07, "A": 0.08, "B": 0.09, "C": 0.08, "R": 0.07}[sec]
        for j, m in enumerate(tones):
            place(dry, saw_pad(mtof(m - 12), BAR2 * 1.02), t0, pad_g, -0.5 + j * 0.5)

        # --- 베이스: I/A 는 2분음표, B/C/R 은 8분 드라이브
        if sec in ("I", "A"):
            for b in (0, 2):
                place(dry, bass(mtof(root), BEAT2 * 1.9), t0 + b * BEAT2, 0.36)
        else:
            for i in range(8):
                place(dry, bass(mtof(root + (12 if i % 2 else 0)), BEAT2 * 0.46), t0 + i * 0.5 * BEAT2, 0.36)

        # --- 드럼
        if sec == "I":
            # 심장박동 같은 타이코
            place(drums, tk_lo, t0, 0.55 + 0.1 * sec_bar, -0.15)
            place(drums, tk_lo, t0 + 0.75 * BEAT2, 0.35 + 0.08 * sec_bar, -0.15)
            if sec_bar >= 2:
                for i in range(16):
                    place(drums, hc_s, t0 + i * 0.25 * BEAT2, 0.03 + 0.015 * (i % 4 == 0), 0.4)
        elif sec == "A":
            for b in (0, 2):
                place(drums, k_s, t0 + b * BEAT2, 0.7)
            place(drums, tk_lo, t0 + 2.75 * BEAT2, 0.35, -0.15)
            for i in range(16):
                place(drums, hc_s, t0 + i * 0.25 * BEAT2, 0.035 + 0.02 * (i % 4 == 0), 0.4)
        elif sec == "B":
            for b in (0, 1.5, 2):
                place(drums, k_s, t0 + b * BEAT2, 0.8)
            for b in (1, 3):
                place(drums, sn_s, t0 + b * BEAT2, 0.25 + 0.15 * ramp, 0.05)
            place(drums, tk_lo, t0, 0.55, -0.2)
            place(drums, tk_hi, t0 + 2.5 * BEAT2, 0.4, 0.25)
            for i in range(8):
                place(drums, hc_s, t0 + i * 0.5 * BEAT2, 0.07, 0.4)
        elif sec == "C":
            for b in (0, 1.5, 2, 3.5):
                place(drums, k_s, t0 + b * BEAT2, 0.9)
            if not last:
                for b in (1, 3):
                    place(drums, sn_s, t0 + b * BEAT2, 0.5, 0.05)
            place(drums, tk_lo, t0, 0.8, -0.2)
            place(drums, tk_hi, t0 + 2.5 * BEAT2, 0.55, 0.25)
            for i in range(8):
                place(drums, hc_s, t0 + i * 0.5 * BEAT2, 0.09, 0.4)
        else:  # R: 가라앉으며 긴장 유지
            place(drums, tk_lo, t0, 0.7, -0.2)
            place(drums, tk_lo, t0 + 1.5 * BEAT2, 0.45, -0.2)
            place(drums, tk_hi, t0 + 3 * BEAT2, 0.4, 0.25)
        # 섹션 전환 직전: 팀파니 롤 크레셴도 (A→B, B→C 만)
        if last and sec in ("A", "B"):
            for i in range(16):
                place(drums, timp, t0 + i * 0.25 * BEAT2, 0.1 + i * (0.03 if sec == "B" else 0.02), -0.1)
            if sec == "B":
                for i in range(8):
                    place(drums, sn_s, t0 + (2 + i * 0.25) * BEAT2, 0.2 + i * 0.05, 0.1)
        if sec_bar == 0 and sec in ("B", "C"):
            place(drums, cr_s, t0, 0.22 if sec == "B" else 0.32, -0.3)

        # --- 브라스 스탭: C 에서만 (절제)
        if sec == "C":
            for b, d in ((0, 0.3), (0.75, 0.25), (1.5, 0.5)):
                for j, m in enumerate(tones):
                    place(dry, brass(mtof(m - 12), BEAT2 * d, 0.9), t0 + b * BEAT2, 0.08, -0.4 + j * 0.4)

        # --- 멜로디: A 는 부드러운 호른(한 옥타브 아래), B 는 호른+옥타브, C 는 밝은 브라스 풀 섹션
        for (b, d, m) in MELODY2[bar]:
            if sec == "A":
                place(dry, brass(mtof(m - 12), BEAT2 * d * 0.95, 0.68), t0 + b * BEAT2, 0.34, 0.05)
            elif sec == "B":
                place(dry, brass(mtof(m - 12), BEAT2 * d * 0.95, 0.78), t0 + b * BEAT2, 0.32, 0.05)
                place(dry, brass(mtof(m), BEAT2 * d * 0.95, 0.75), t0 + b * BEAT2, 0.14, -0.2)
            else:
                place(dry, brass(mtof(m), BEAT2 * d * 0.95, 1.0), t0 + b * BEAT2, 0.36, 0.05)
                place(dry, brass(mtof(m - 12), BEAT2 * d * 0.95, 0.85), t0 + b * BEAT2, 0.22, -0.15)

        # --- 관중: 최소한으로 (C 진입 구호 + R 발구르기)
        if sec == "C" and sec_bar == 0:
            place(crowd, heys[0], t0, 0.8)
        if sec == "C" and sec_bar == 4:
            place(crowd, heys[1], t0, 0.6)
        if sec == "R":
            for b in (0, 1):
                place(crowd, stomp, t0 + b * BEAT2, 0.45 - 0.08 * sec_bar)

    # 호루라기: C(클라이맥스) 진입 직전 한 번
    t0 = 20 * BAR2
    place(dry, whistle(0.14), t0 - 0.5 * BEAT2, 0.16, 0.4)
    place(dry, whistle(0.3), t0, 0.16, 0.4)

    for ch in range(2):  # 현악은 어둡게 (잔잔한 톤)
        strings[:, ch] = fft_filter(strings[:, ch], lo=80, hi=3800)
    dry += strings
    wet = reverb(dry + drums * 0.45 + crowd * 0.55, seconds=2.2, decay=0.6, mix=0.3)
    mix = wet[:n] + drums * 0.38 + crowd * 0.2
    L = int(round(loop_len * SR))
    out = mix[:L].copy()
    tail_part = mix[L:]
    out[: len(tail_part)] += tail_part
    for ch in range(2):
        out[:, ch] = fft_filter(out[:, ch], lo=30, hi=7500)
    out = np.tanh(out / np.max(np.abs(out)) * 1.2) / np.tanh(1.2)
    return out

# ----------------------------------------------------------------------------- BGM v1 (이전 버전, 참고용)
BPM = 140
BEAT = 60.0 / BPM
BAR = BEAT * 4

CHORDS = {
    "Dm": (38, [62, 65, 69]),
    "Bb": (46, [62, 65, 70]),
    "C": (36, [64, 67, 72]),
    "A": (45, [61, 64, 69]),
    "Gm": (43, [62, 67, 70]),
    "F": (41, [60, 65, 69]),
}
SEC_A = ["Dm", "Bb", "C", "A"] * 2
SEC_B = ["Gm", "Bb", "C", "A", "F", "C", "Dm", "A"]
SEC_C = ["F", "C", "Bb", "C", "F", "C", "Bb", "A"]
PROG = SEC_A + SEC_B + SEC_A + SEC_C  # 32마디

# (박자 위치, 길이(박), MIDI) - 오리지널 멜로디
MEL_A = [
    [(0, .5, 69), (.5, .5, 74), (1, .5, 77), (1.5, 1.5, 81), (3, .5, 79), (3.5, .5, 77)],
    [(0, .75, 79), (.75, .25, 77), (1, 1, 74), (2, .5, 70), (2.5, .5, 74), (3, 1, 77)],
    [(0, .5, 76), (.5, .5, 79), (1, 1, 84), (2, .5, 82), (2.5, .5, 81), (3, 1, 79)],
    [(0, 1.5, 81), (1.5, .5, 76), (2, 1, 73), (3, 1, 76)],
    [(0, .5, 69), (.5, .5, 74), (1, .5, 77), (1.5, 1.5, 81), (3, .5, 79), (3.5, .5, 77)],
    [(0, .5, 86), (.5, .5, 84), (1, 1, 82), (2, .5, 77), (2.5, .5, 79), (3, 1, 82)],
    [(0, .5, 84), (.5, .5, 82), (1, .5, 81), (1.5, .5, 79), (2, 1, 76), (3, 1, 79)],
    [(0, 2.5, 81), (3, .5, 73), (3.5, .5, 76)],
]
MEL_B = [
    [(0, 1.5, 74), (1.5, .5, 70), (2, 1, 67), (3, .5, 69), (3.5, .5, 70)],
    [(0, 1, 74), (1, 1, 77), (2, 1, 74), (3, 1, 72)],
    [(0, 1.5, 76), (1.5, .5, 72), (2, 1, 67), (3, .5, 69), (3.5, .5, 72)],
    [(0, 1, 73), (1, 1, 76), (2, 2, 81)],
    [(0, 1, 81), (1, .5, 84), (1.5, .5, 81), (2, 1, 77), (3, 1, 81)],
    [(0, 1, 79), (1, .5, 76), (1.5, .5, 79), (2, 2, 84)],
    [(0, .5, 77), (.5, .5, 76), (1, .5, 74), (1.5, .5, 77), (2, 1, 81), (3, 1, 86)],
    [(0, 2, 85), (2, .5, 81), (2.5, .5, 79), (3, .5, 77), (3.5, .5, 76)],
]
MEL_C = [
    [(0, 1.5, 84), (1.5, .5, 81), (2, .5, 77), (2.5, .5, 81), (3, 1, 84)],
    [(0, .5, 86), (.5, .5, 84), (1, 1, 79), (2, 1, 76), (3, 1, 79)],
    [(0, .5, 77), (.5, .5, 79), (1, 1, 82), (2, 1, 86), (3, .5, 84), (3.5, .5, 82)],
    [(0, 3, 84), (3, .5, 76), (3.5, .5, 79)],
    [(0, 1.5, 84), (1.5, .5, 81), (2, .5, 77), (2.5, .5, 81), (3, 1, 84)],
    [(0, 1, 88), (1, .5, 86), (1.5, .5, 84), (2, 1, 79), (3, 1, 84)],
    [(0, 1, 86), (1, .5, 82), (1.5, .5, 86), (2, 1, 89), (3, 1, 86)],
    [(0, 1, 88), (1, 1, 85), (2, 1.5, 81)],
]
MELODY = MEL_A + MEL_B + MEL_A + MEL_C


def make_bgm_v1():
    nbars = len(PROG)
    loop_len = nbars * BAR
    tail = 2.5
    n = int((loop_len + tail) * SR)
    dry = np.zeros((n, 2))
    drums = np.zeros((n, 2))

    k_s, sn_s, hc_s, ho_s, cr_s = kick(), snare(), hat(False), hat(True), crash()
    cclap = crowd_clap(30)
    tom_hi, tom_lo = tom(165), tom(120)
    clap_s = clap_one()

    for bar, chord in enumerate(PROG):
        t0 = bar * BAR
        sec = bar // 8  # 0:A 1:B 2:A' 3:C
        root, tones = CHORDS[chord]
        full = sec in (2, 3)
        last_bar_of_sec = bar % 8 == 7

        # --- 드럼
        if sec == 1:
            kicks = [0, 2]
        elif sec == 3:
            kicks = [0, 1, 2, 3]
        else:
            kicks = [0, 1.5, 2]
        for b in kicks:
            place(drums, k_s, t0 + b * BEAT, 0.95)
        if not (last_bar_of_sec):
            for b in (1, 3):
                place(drums, sn_s, t0 + b * BEAT, 0.55 if sec != 1 else 0.35, 0.05)
        else:
            # 필인: 1~2박 스네어, 3~4박 16분 스네어 + 탐
            place(drums, sn_s, t0 + 1 * BEAT, 0.55)
            for i in range(8):
                place(drums, sn_s, t0 + (2 + i * 0.25) * BEAT, 0.25 + i * 0.04, -0.3 + i * 0.08)
            place(drums, tom_hi, t0 + 2.5 * BEAT, 0.5, -0.3)
            place(drums, tom_lo, t0 + 3.0 * BEAT, 0.55, 0.3)
        for i in range(8):
            if sec == 3 and i % 2 == 1:
                place(drums, ho_s, t0 + i * 0.5 * BEAT, 0.13, 0.35)
            else:
                place(drums, hc_s, t0 + i * 0.5 * BEAT, 0.10 if i % 2 == 0 else 0.07, 0.35)
        if bar % 8 == 0:
            place(drums, cr_s, t0, 0.28, -0.3)

        # (관중 박수는 득점 시 효과음으로만 재생 — BGM 에는 넣지 않음)

        # --- 베이스: 8분 옥타브 펄스
        for i in range(8):
            m = root if i % 2 == 0 else root + 12
            if sec == 1 and i % 2 == 1:
                continue
            place(dry, bass(mtof(m), BEAT * 0.48), t0 + i * 0.5 * BEAT, 0.45)

        # --- 패드 (B, C 구간)
        if sec in (1, 3):
            for j, m in enumerate(tones):
                place(dry, saw_pad(mtof(m), BAR * 1.02), t0, 0.12, -0.5 + j * 0.5)

        # --- 브라스 스탭 (A, A', C 구간) : 싱코페이션
        if sec != 1:
            for b, d in ((0, 0.35), (1.5, 0.3), (2.5, 0.6)):
                for j, m in enumerate(tones):
                    place(dry, brass(mtof(m), BEAT * d, 0.95), t0 + b * BEAT, 0.09, -0.4 + j * 0.4)

        # --- 멜로디 (브라스 리드)
        gain = 0.32 if sec != 1 else 0.27
        for (b, d, m) in MELODY[bar]:
            note = brass(mtof(m), BEAT * d * 0.97, 1.05)
            place(dry, note, t0 + b * BEAT, gain, 0.05)
            if full:  # 브라스 섹션 옥타브 유니즌
                place(dry, brass(mtof(m - 12), BEAT * d * 0.97, 0.9), t0 + b * BEAT, gain * 0.55, -0.15)

    # --- 호루라기 (A' 와 C 시작) : "삑-삑!"
    for bar in (16, 24):
        t0 = bar * BAR
        place(dry, whistle(0.16), t0 - 0.5 * BEAT, 0.22, 0.4)
        place(dry, whistle(0.32), t0, 0.22, 0.4)

    wet = reverb(dry + drums * 0.6, seconds=1.4, decay=0.4, mix=0.25)
    mix = wet[:n] + drums * 0.4
    # 루프 이음새: 꼬리를 앞부분에 겹쳐 자연스럽게 반복
    L = int(round(loop_len * SR))
    out = mix[:L].copy()
    tail_part = mix[L:]
    out[: len(tail_part)] += tail_part
    for ch in range(2):  # 고음 정리 (하이햇/심벌 거친 느낌 완화)
        out[:, ch] = fft_filter(out[:, ch], lo=30, hi=8500)
    out = np.tanh(out / np.max(np.abs(out)) * 1.4) / np.tanh(1.4)
    return out


# ----------------------------------------------------------------------------- 효과음
def make_cheer(dur=4.0):
    n = int(dur * SR)
    t = secs(n)
    env = np.clip(t / 0.35, 0, 1) ** 0.8 * np.clip((dur - t) / 1.8, 0, 1) ** 1.2
    a = crowd_voices(dur, 36, "yeah", glide=1.15, env=env)
    b = crowd_voices(dur, 36, "ah", glide=1.1, env=env)
    roar = crowd_roar(dur, env) * 0.5
    out = to_stereo_wide(a + roar, b + roar)
    # 팬들 휘파람
    for _ in range(4):
        d = rng.uniform(0.5, 1.0)
        tt = secs(int(d * SR))
        f = rng.uniform(1800, 2400) * (1 + 0.35 * np.sin(np.pi * tt / d))
        w = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) ** 2
        place(out, w, rng.uniform(0.2, dur - d - 0.3), 0.12, rng.uniform(-0.8, 0.8))
    out += make_applause(dur, density=180, env_shape=(0.3, dur - 1.6)) * 0.6
    return out


def make_applause(dur=4.0, density=260, env_shape=(0.25, 2.2)):
    n = int(dur * SR)
    out = np.zeros((n, 2))
    kernels = []
    for _ in range(24):
        c = clap_one()[: int(0.12 * SR)]
        kernels.append(fft_filter(c, lo=rng.uniform(600, 1200), hi=rng.uniform(2000, 4200)))
    rise, sustain_end = env_shape
    total = int(density * dur)
    times = rng.uniform(0, dur, total * 2)
    for tt in times:
        dens = min(1.0, tt / rise) if tt < rise else (1.0 if tt < sustain_end else max(0.0, 1 - (tt - sustain_end) / (dur - sustain_end)))
        if rng.random() > dens * 0.5:
            continue
        k = kernels[rng.integers(len(kernels))]
        place(out, k, tt, rng.uniform(0.3, 1.0), rng.uniform(-0.95, 0.95))
    return out


def make_ooh(dur=1.8):
    n = int(dur * SR)
    t = secs(n)
    env = np.clip(t / 0.25, 0, 1) * np.clip((dur - t) / 0.7, 0, 1)
    a = crowd_voices(dur, 30, "oo", glide=1.35, env=env, onset_spread=0.12)
    b = crowd_voices(dur, 30, "oo", glide=1.3, env=env, onset_spread=0.12)
    return to_stereo_wide(a, b)


def make_aww(dur=1.7):
    n = int(dur * SR)
    t = secs(n)
    env = np.clip(t / 0.12, 0, 1) * np.clip((dur - t) / 0.9, 0, 1)
    a = crowd_voices(dur, 30, "aw", glide=0.72, env=env, onset_spread=0.1)
    b = crowd_voices(dur, 30, "aw", glide=0.75, env=env, onset_spread=0.1)
    return to_stereo_wide(a, b)


def make_ambience(dur=12.0):
    """관중 웅성거림 루프 (끝과 시작을 크로스페이드해서 이음새 없음)."""
    xf = 1.5
    total = dur + xf
    n = int(total * SR)
    t = secs(n)
    chans = []
    for ch in range(2):
        a = crowd_voices(total, 26, "eh", syllable_rate=(2.5, 5.5), onset_spread=0.0)
        b = crowd_voices(total, 20, "ah", syllable_rate=(2.0, 4.5), onset_spread=0.0)
        swell = 0.8 + 0.2 * np.sin(2 * np.pi * t / 6.0 + ch)
        roar = fft_filter(rng.standard_normal(n), lo=200, hi=1800) * 0.25
        chans.append((a + b * 0.8 + roar) * swell)
    out = np.stack(chans, axis=1)
    N = int(dur * SR)
    X = int(xf * SR)
    loop = out[:N].copy()
    ramp = np.linspace(0, 1, X)[:, None]
    loop[:X] = out[:X] * ramp + out[N:N + X] * (1 - ramp)
    return loop


def make_fanfare():
    dur = 3.4
    n = int(dur * SR)
    out = np.zeros((n, 2))
    b = 60.0 / 150
    # 오리지널 승리 팡파르: D장조 상행 셋잇단 → 긴 화음
    seq = [(0, 62), (1 / 3, 66), (2 / 3, 69), (1, 74), (4 / 3, 69), (5 / 3, 74)]
    for off, m in seq:
        place(out, brass(mtof(m + 12), b * 0.3, 1.1), off * b, 0.35, 0.1)
        place(out, brass(mtof(m), b * 0.3, 0.9), off * b, 0.2, -0.1)
    for j, m in enumerate((62, 66, 69, 74, 78)):
        place(out, brass(mtof(m + 12), dur - 2.2 * b - 0.1, 1.0), 2 * b, 0.16, -0.6 + j * 0.3)
    place(out, brass(mtof(50), dur - 2.2 * b - 0.1, 0.8), 2 * b, 0.25)
    for i in range(10):  # 스네어 롤
        place(out, snare(), i * b / 6, 0.08 + i * 0.012, 0.2)
    place(out, crash(), 2 * b, 0.3)
    place(out, kick(), 2 * b, 0.8)
    place(out, tom(90), 2 * b, 0.6)
    out = reverb(out, 1.6, 0.45, 0.25)[:n]
    env = np.clip((dur - secs(n)) / 0.6, 0, 1)[:, None]
    out = out * env
    for ch in range(2):
        out[:, ch] = fft_filter(out[:, ch], hi=7500)
    return out


def make_whistle_triple():
    out = np.zeros((int(1.75 * SR), 2))
    place(out, whistle(0.28), 0.0, 1.0)
    place(out, whistle(0.28), 0.42, 1.0)
    place(out, whistle(0.85), 0.84, 1.0)
    return out


def main():
    out_dir = sys.argv[1] if len(sys.argv) > 1 else "Assets/Resources/StadiumAudio"
    os.makedirs(out_dir, exist_ok=True)
    print("Generating stadium audio ->", out_dir)
    write_wav(os.path.join(out_dir, "bgm_stadium.wav"), make_bgm(), peak=0.8)
    write_wav(os.path.join(out_dir, "whistle_short.wav"), whistle(0.32))
    write_wav(os.path.join(out_dir, "whistle_long.wav"), whistle(0.95))
    write_wav(os.path.join(out_dir, "whistle_triple.wav"), make_whistle_triple())
    write_wav(os.path.join(out_dir, "crowd_cheer.wav"), make_cheer())
    write_wav(os.path.join(out_dir, "crowd_applause.wav"), make_applause())
    write_wav(os.path.join(out_dir, "crowd_ooh.wav"), make_ooh())
    write_wav(os.path.join(out_dir, "crowd_aww.wav"), make_aww())
    write_wav(os.path.join(out_dir, "crowd_ambience_loop.wav"), make_ambience(), peak=0.7)
    write_wav(os.path.join(out_dir, "fanfare_victory.wav"), make_fanfare())


if __name__ == "__main__":
    main()

