"""Original Yeolmae promo score. Deterministic synthesis; no samples/services.

120 BPM, 4/4, D major. 24 s full / 8 s cutdown, PCM16 stereo 48 kHz.
Run from any directory: python tools/promo/score.py
"""
from pathlib import Path
import math
import wave
import numpy as np

SR = 48000
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'output' / 'promo'
RNG = np.random.default_rng(1214)
TAU = 2 * np.pi


def freq(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def tone(midi, dur=1.3, kind='pluck'):
    t = np.arange(round(dur * SR)) / SR
    f = freq(midi)
    if kind == 'bass':
        y = (np.sin(TAU*f*t) + .22*np.sin(TAU*2*f*t) + .08*np.sin(TAU*3*f*t))
        y *= (1-np.exp(-t*160))*np.exp(-t*4)
    elif kind == 'bell':
        y = sum(a*np.sin(TAU*f*k*t)*np.exp(-t*d) for k,a,d in [(1,1,2.8),(2,.25,5),(3,.08,9)])
        y *= (1-np.exp(-t*400))
    elif kind == 'marimba':
        y = np.sin(TAU*f*t)*np.exp(-t*5.2)
        y += .27*np.sin(TAU*f*4.01*t)*np.exp(-t*23)
        y += .09*np.sin(TAU*f*10.01*t)*np.exp(-t*36)
        y *= (1-np.exp(-t*500))
    else:
        y = np.zeros(len(t))
        for h in range(1,9):
            y += (1 / h**1.65)*np.sin(TAU*f*h*t + .08*h)*np.exp(-t*(2.8+h*1.7))
        y += .04*np.sin(TAU*f*.998*t)*np.exp(-t*3)
        y *= (1-np.exp(-t*600))
    y *= np.minimum(1, np.maximum(0,(dur-t)/.035))
    return y


def drum(kind):
    dur = .28 if kind == 'kick' else .14
    t = np.arange(round(dur*SR))/SR
    noise = RNG.normal(0,1,len(t))
    if kind == 'kick':
        phase = TAU*(52*t+58*.018*(1-np.exp(-t/.018)))
        return np.sin(phase)*np.exp(-t*21)*(1-np.exp(-t*1000))
    if kind == 'brush':
        smooth = np.convolve(noise,np.ones(5)/5,mode='same')
        return (.7*smooth+.2*np.sin(TAU*175*t))*np.exp(-t*35)*(1-np.exp(-t*900))
    high = noise-np.convolve(noise,np.ones(9)/9,mode='same')
    return high*np.exp(-t*65)*(1-np.exp(-t*1300))*.3


def add(bus, y, at, gain=1, pan=0):
    start = round(at*SR)
    n = min(len(y),len(bus)-start)
    if n <= 0:
        return
    angle = (pan+1)*np.pi/4
    bus[start:start+n,0] += y[:n]*gain*np.cos(angle)
    bus[start:start+n,1] += y[:n]*gain*np.sin(angle)


def phrase(bus, start, notes, gain=.14):
    for beat,midi in notes:
        add(bus,tone(midi,1.4,'marimba'),start+beat*.5,gain,.12)


def logo(bus, start, duration):
    # Four-note sonic signature: A, B, F#, D. Warm sixth resolves to tonic.
    for dt,note in [(0,81),(.25,83),(.5,78),(.875,74)]:
        add(bus,tone(note,2.2,'bell'),start+dt,.125,dt*.3-.12)
    for j,note in enumerate([50,57,62,66,69,74]):
        add(bus,tone(note,min(2.5,duration),'pluck'),start+j*.018,.12,(j-2.5)*.15)
    add(bus,tone(38,1.8,'bass'),start,.19)


def finish(music, effects, name):
    # Small stereo room reflections; dry center keeps bass and UI intelligible.
    wet = music.copy()
    for sec,gain in [(.071,.12),(.113,.10),(.179,.07),(.263,.045)]:
        d=round(sec*SR)
        wet[d:] += music[:-d,::-1]*gain
    mix = wet + effects
    # Gentle saturation, not a hard clipping limiter. Leave mastering headroom.
    mix = np.tanh(mix*.92)
    peak=float(np.max(np.abs(mix)))
    mix *= (10**(-3.2/20))/peak
    ramp=round(.012*SR)
    mix[:ramp] *= np.linspace(0,1,ramp)[:,None]
    tail=round(.5*SR)
    mix[-tail:] *= np.linspace(1,0,tail)[:,None]**1.7
    # TPDF dither at one 16-bit quantization step.
    dither=(RNG.random(mix.shape)-RNG.random(mix.shape))/65536
    pcm=np.round(np.clip(mix+dither,-1,.999969)*32767).astype('<i2')
    path=OUT/name
    with wave.open(str(path),'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    rms=float(np.sqrt(np.mean(mix**2)))
    corr=float(np.corrcoef(mix.T)[0,1])
    print(f'{name}: {len(mix)/SR:.3f}s / {len(mix)} samples, '
          f'peak {20*np.log10(np.max(np.abs(mix))):.2f} dBFS, '
          f'RMS {20*np.log10(rms):.2f} dBFS, stereo correlation {corr:.3f}, '
          f'{path.stat().st_size/1e6:.2f} MB')


def full():
    music=np.zeros((24*SR,2)); sfx=np.zeros_like(music)
    # Low-register open voicings leave room for the marimba melody.
    chords=[(38,[62,66,69,73]),(37,[61,64,69,71]),
            (35,[62,66,69,71]),(31,[59,62,66,69]),
            (42,[57,62,66,69]),(33,[61,64,66,69]),
            (35,[59,62,66,69]),(31,[59,62,66,69]),
            (33,[61,64,67,71]),(38,[62,66,69,73])]
    for bar,(root,voicing) in enumerate(chords):
        at=bar*2
        # Syncopated finger-picked guitar accompaniment, not block chords.
        pattern=[(0,0),(.375,2),(.75,1),(1,3),(1.375,2),(1.75,1)]
        for j,(offset,index) in enumerate(pattern):
            add(music,tone(voicing[index],1.2),at+offset,.105 if bar>1 else .085,(-.36 if j%2 else .34))
        add(music,tone(root,.7,'bass'),at,.21)
        if bar>=2:
            add(music,tone(root+7,.55,'bass'),at+1,.14)
        if bar>=1:
            for dt in [0,1]: add(music,drum('kick'),at+dt,.11)
            for dt in [.5,1.5]: add(music,drum('brush'),at+dt,.11,-.08)
            for step in range(8):
                add(music,drum('hat'),at+step*.25,.035 if step%2==0 else .025,(-.5 if step%2 else .5))
    motifs=[[(0,74),(1.5,78),(2.5,81)],
            [(0,76),(1,73),(2,71)],
            [(0,74),(1,78),(2.5,81),(3.5,78)],
            [(0,79),(1.5,78),(2.5,74)],
            [(0,78),(1,81),(2,83),(3,81)],
            [(0,76),(1.5,73),(2.5,71)],
            [(0,74),(1,78),(2.5,81),(3.5,83)],
            [(0,79),(1,78),(2,74)],
            [(0,76),(1,73),(2,71),(3,73)],
            [(0,74),(1,78),(2,81)]]
    for i,notes in enumerate(motifs): phrase(music,i*2,notes,.14 if i>=2 else .13)
    # Tactile UI taps, a gentle review swoosh, then a major-triad success cue.
    for at in [4,7,10,13.5,16]:
        add(sfx,tone(86,.07,'marimba'),at,.05)
    for dt,note in [(0,74),(.12,78),(.24,81)]:
        add(sfx,tone(note,1.25,'bell'),18+dt,.15,dt-.12)
    logo(music,20,4)
    add(music,tone(74,1.7,'bell'),22,.055,.28)
    finish(music,sfx,'music.wav')


def short():
    music=np.zeros((8*SR,2)); sfx=np.zeros_like(music)
    chords=[(38,[62,66,69,73]),(35,[62,66,69,71]),(33,[61,64,67,71])]
    for bar,(root,notes) in enumerate(chords):
        at=bar*2
        for j,dt in enumerate([0,.375,.75,1,1.375,1.75]):
            add(music,tone(notes[j%4],1.2),at+dt,.10,(-.3 if j%2 else .3))
        add(music,tone(root,.8,'bass'),at,.21)
        for dt in [0,1]: add(music,drum('kick'),at+dt,.10)
        for dt in [.5,1.5]: add(music,drum('brush'),at+dt,.09)
        for dt in np.arange(0,2,.25): add(music,drum('hat'),at+dt,.025,.4)
    phrase(music,0,[(0,74),(1.5,78),(2.5,81)])
    phrase(music,2,[(0,74),(1,78),(2.5,81),(3.5,78)])
    phrase(music,4,[(0,76),(1,73),(2,71),(3,73)])
    add(sfx,tone(86,.07,'marimba'),2,.05)
    logo(music,6,2)
    finish(music,sfx,'short.wav')


if __name__ == '__main__':
    OUT.mkdir(parents=True,exist_ok=True)
    full()
    short()
