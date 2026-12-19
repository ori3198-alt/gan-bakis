"""מוזיקת רקע רכה לפרקי האקדמיה: מרימבה עדינה, פד חם ובס, ועוד "פופ" קטן כשאלמנט נכנס.
python3 music.py cues.json out.wav  (cues.json נוצר על ידי render.js)"""
import json, sys, wave
import numpy as np

SR = 44100
cfg = json.load(open(sys.argv[1]))
total = cfg['total'] + 0.3
N = int(total * SR)
mix = np.zeros(N)
rng = np.random.default_rng(7)

def note(m):  # MIDI -> Hz
    return 440 * 2 ** ((m - 69) / 12)

def add(sig, t):
    i = int(t * SR)
    if i >= N: return
    j = min(N, i + len(sig)); mix[i:j] += sig[:j - i]

def marimba(f, dur=1.2, amp=.22):
    t = np.arange(int(dur * SR)) / SR
    env = np.exp(-t * 5.5) * np.minimum(1, t * 400)
    return amp * env * (np.sin(2*np.pi*f*t) + .35*np.sin(2*np.pi*f*4*t)*np.exp(-t*18) + .12*np.sin(2*np.pi*f*2.01*t))

def pad(fs, dur, amp=.05):
    t = np.arange(int(dur * SR)) / SR
    env = np.minimum(1, t / .8) * np.minimum(1, (dur - t) / .9)
    s = sum(np.sin(2*np.pi*f*t + k) + .3*np.sin(2*np.pi*f*2*t) for k, f in enumerate(fs))
    return amp * env * s / len(fs)

def bass(f, dur=.6, amp=.16):
    t = np.arange(int(dur * SR)) / SR
    return amp * np.exp(-t * 4) * np.minimum(1, t * 200) * np.sin(2*np.pi*f*t)

bpm = cfg.get('bpm', 92); beat = 60 / bpm; bar = 4 * beat
# C – Am – F – G, שני תיבות לכל אקורד בפרק הזמן
prog = [(60, [60, 64, 67]), (57, [57, 60, 64]), (53, [53, 57, 60]), (55, [55, 59, 62])]
penta = [0, 2, 4, 7, 9]
bars = int(total / bar) + 1
for b in range(bars):
    root, ch = prog[(b // 2) % 4]
    t0 = b * bar
    add(pad([note(m) for m in ch], bar + .9), t0)
    add(bass(note(root - 24)), t0); add(bass(note(root - 24 + 7), amp=.1), t0 + 2 * beat)
    # מלודיה: שמיניות עם הפסקות, בצלילי הסולם הפנטטוני סביב האקורד
    for k in range(8):
        if rng.random() < (.45 if k % 2 else .2): continue
        base = 72 + (ch[0] % 12) - 0
        m = 72 + penta[rng.integers(0, 5)] + (12 if rng.random() < .15 else 0)
        add(marimba(note(m), amp=.16 if k % 2 else .2), t0 + k * beat / 2)

# אפקטים עדינים
for c in cfg['cues']:
    if c['k'] == 'pop':
        d = .09; t = np.arange(int(d * SR)) / SR
        f = 520 + 500 * t / d
        add(.07 * np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t * 30), c['t'] + .05)
    else:  # מעבר סצנה: צליל פעמון רך
        add(marimba(note(84), 1.6, .12), c['t']); add(marimba(note(88), 1.4, .09), c['t'] + .08)

# עמעום בהתחלה ובסוף, ונרמול
t = np.arange(N) / SR
mix *= np.minimum(1, t / 1.2) * np.clip((total - t) / 2.5, 0, 1)
mix = np.tanh(mix * 1.4) ; mix *= .5 / max(1e-9, np.abs(mix).max())
st = np.stack([mix, np.roll(mix, 90) * .96], 1)  # מעט רוחב סטריאו
with wave.open(sys.argv[2], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype('<i2').tobytes())
print('music', round(total, 1), 's')
