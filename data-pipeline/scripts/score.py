"""Render the original four movements of 徐霞客游记 · 舆图志.
Python 3, numpy, scipy and lameenc. No samples or external soundfonts.
Run: python data-pipeline/scripts/score.py [ridge river grotto cloister]
"""
import sys
from pathlib import Path

import lameenc
import numpy as np
from scipy import signal

OUT = Path(__file__).resolve().parents[2] / "frontend/public/assets/music"
SR = 44100
TAU = 2 * np.pi
rng = np.random.default_rng()
# Jianpu in D. Lower case = octave below, upper = middle, + = octave above.
PITCH = dict(zip('defgabDEF GAB'.replace(' ', ''), [50,52,54,55,57,59,62,64,66,67,69,71]))


def note(key):
    return PITCH[key[-1]] + (key.count('+') - key.count('-')) * 12


def frequency(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def clock(seconds):
    return np.arange(round(seconds * SR)) / SR


def band(x, lo, hi, order=2):
    return signal.sosfilt(signal.butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x)


def string(midi, kind='qin', bend=0):
    """Damped string modes, off-centre pick, two courses, body and finger contact."""
    f = frequency(midi + rng.normal(0, .018))
    silk = kind == 'qin'
    harmonic = kind == 'harmonic'
    t = clock(3.8 if not silk else 3.55)
    # After a slide the fretting hand remains on the string and rocks gently.
    cents = (6.5 if silk else 11) * np.exp(-32*t)
    cents += -bend * 100 * np.exp(-((t / .118)**2))
    if bend:
        cents += 13 * np.sin(TAU * (4.45*t - .4)) * np.minimum(t, 1)
    phi = np.cumsum(2 ** (cents/1200)) * (TAU*f/SR)
    pluck = rng.uniform(.134, .19) if silk else rng.uniform(.088, .15)
    y = np.zeros_like(t)
    for h in range(1, 7 if harmonic else (12 if silk else 17)):
        if f*h > 13200:
            break
        k = h * (1 + (h*h - 1) * (.000043 if silk else .000022))
        level = np.sin(pluck * np.pi * h) / (np.sin(pluck * np.pi) * h**1.37)
        if harmonic:
            level *= h**-1.35
        rate = (1.85 if silk else 1.52) * ((f/300)**.19) + (h-1) * (.71 if silk else .52)
        a = np.exp(-rate*t)
        v = np.sin(phi*k) + .19*np.sin(phi*k*1.00195 + h*.32)
        y += level * a * v
    y *= (1-np.exp(-t*(230 if harmonic else 780))) * np.minimum(1, (t[-1]-t)/.07)
    finger = rng.normal(size=t.size)
    y += band(finger, 1200, 5900) * (.15 if silk else .22) * np.exp(-105*t)
    y += band(finger, 260, 720) * .31 * np.exp(-41*t)
    return y * (.94 if not harmonic else .81)


def wind(midi, seconds, kind, accent):
    """A breath with tonguing, onset scoop, late vibrato and a tapered end."""
    f = frequency(midi + rng.uniform(-.035,.035))
    t = clock(seconds+.115)
    shape = {'xiao': [1,.235,.095,.046,.015,.008],
             'dizi': [1,.32,.17,.082,.045,.026],
             'xun': [1,.135,.056,.018,.009,.004]}[kind]
    slow = np.interp(t, np.arange(0,t[-1]+.045,.045), rng.normal(0,2.8, int(t[-1]/.045)+2))
    vib = np.sin(TAU*(rng.uniform(4.65,5.1)*t - .08*t*t))
    swell = np.clip((t-.18)*2,0,1)
    end = np.minimum(1,(t[-1]-t)/min(.23, seconds*.28))
    cents = slow + 12*vib*swell - (20+accent*85)*np.exp(-t/.056) - 34*(1-end)**2
    phi = TAU*f/SR * np.cumsum(2**(cents/1200))
    breath = np.minimum(1,t/min(.12,seconds*.26))
    shape_env = np.sin(np.pi*.5*breath)**1.4 * np.sin(np.pi*.5*end)**1.15
    air = rng.normal(size=t.size)
    y = np.zeros_like(t)
    for h, a in enumerate(shape, 1):
        y += a*np.sin(h*phi+h*.6) * (1 + (h-1)*(.035*np.sin(t*5.5)+slow*.004))
    y = y * (.88 + .1*np.sin(3.1*t) + .03*vib*swell) * shape_env
    y += (.13 + .23*np.exp(-t/.085))*band(air, f*.86, f*1.37) * shape_env
    y += .044*band(air,1240,4800)*shape_env*(.45+1.8*np.exp(-t/.115))
    return y


def bow(midi, seconds):
    t = clock(seconds + .86)
    base = frequency(midi)
    y = np.zeros_like(t)
    for detune in [-.058,.004,.049]:
        speed = 1 + .0019*np.sin(TAU*rng.uniform(.23,.48)*t + rng.random()*TAU)
        ph = TAU * base * (2**(detune/12)) * np.cumsum(speed)/SR + rng.random()*TAU
        y += np.sin(ph)+.29*np.sin(2*ph)+.12*np.sin(3*ph)+.06*np.sin(4*ph)
    return y * .46 * np.maximum(0., np.sin(np.pi*t/t[-1]))**1.45


def bronze(midi):
    t = clock(7)
    return sum(amp*np.sin(TAU*frequency(midi)*ratio*t) * np.exp(-rate*t)
               for amp,ratio,rate in [(1,1,.72),(.58,1.003,.8),(.24,2.01,1.02),
                                      (.26,2.68,1.28),(.13,4.17,1.96),(.08,6.44,3.3)]) * (1-np.exp(-t*95))


def hall(x, decay):
    """Circular stereo reflections. The last reverb tail flows into the first bar."""
    t = clock(decay)
    mono = x.mean(axis=0)
    result = np.zeros_like(x)
    for ear in range(2):
        ir = band(rng.normal(size=t.size), 120, 6400)
        ir *= np.exp(-6.7*t/decay)*np.clip((t-.022)/.052,0,1)
        ir /= np.linalg.norm(ir)
        for i, dt in enumerate([.026,.038,.065,.102,.172]):
            ir[round((dt+rng.uniform(0,.013))*SR)] += (-1)**i*(.46-i*.06)
        wet = signal.oaconvolve(mono, ir)
        result[ear] = wet[:mono.size]
        result[ear, :wet.size-mono.size] += wet[mono.size:]
    return result


class Score:
    def __init__(self, bpm, bars, meter=4):
        self.meter = meter
        self.beat = 60/bpm
        self.bars = bars
        self.length = round(bars * self.beat * meter * SR)
        self.mix = np.zeros((2,self.length),dtype=np.float32)

    def voice(self, position, key, kind, amp, length=1):
        if key == '.':
            return
        midi = note(key)
        if kind in ('xiao','xun','dizi'):
            wave = wind(midi, length * self.beat * .948, kind, position % 4 < .2)
            pan = .11
        elif kind == 'bow':
            wave = bow(midi, length*self.beat)
            pan = .22 if midi > 47 else -.22
        elif kind == 'bronze':
            wave,pan = bronze(midi),.25
        else:
            wave = string(midi, kind, 1 if key.startswith('~') else 0)
            pan = -.27 if kind == 'qin' else .22
        pan += rng.uniform(-.09,.09)
        amp *= rng.uniform(.90,1.07)
        event = (np.array([[np.cos((1+pan)*np.pi/4)],[np.sin((1+pan)*np.pi/4)]])*amp*wave)
        start = round((position*self.beat+.06+rng.normal(0,.013))*SR) % self.length
        cut = min(self.length-start, len(wave))
        self.mix[:, start:start+cut] += event[:,:cut]
        if cut < len(wave):
            self.mix[:, :len(wave)-cut] += event[:,cut:]

    def line(self, bar, line, kind, level):
        # Space-delimited pitch:beats, "." rests, "~" a left-hand bend.
        beat = bar*self.meter
        for token in line.split():
            key, _, count = token.partition(':')
            beats = float(count or 1)
            self.voice(beat, key, kind, level * (.78 if beats < .65 else 1), beats)
            beat += beats
        assert beat <= (bar+1)*self.meter+1e-4, (bar, line, beat)

    def cascade(self, at, keys, step, kind, level):
        for i,key in enumerate(keys.split()):
            self.voice(at+step*i,key,kind,level*(1-.05*i))

    def render(self, name, room, wet):
        x = self.mix
        x += hall(x,room)*wet
        # Keep contrast within a phrase. A soft peak knee only catches the loudest attacks.
        x = band(x, 48, 12600)
        x *= .106 / np.sqrt(np.mean(x*x))
        x = .864*np.tanh(x/.864)
        # A few silent milliseconds absorb MP3 priming. The wrap falls in a written rest.
        x[:, :400] *= np.linspace(0,1,400)
        x[:, -400:] *= np.linspace(1,0,400)
        if not np.isfinite(x).all() or np.std(x) < .025:
            raise ValueError('Non-finite or silent mix: ' + name)
        enc = lameenc.Encoder()
        enc.set_bit_rate(160)
        enc.set_in_sample_rate(SR)
        enc.set_channels(2)
        enc.set_quality(2)
        data = enc.encode(np.round(x.T*32767).astype('<i2').tobytes()) + enc.flush()
        (OUT / (name+'.mp3')).write_bytes(data)
        print(name, round(self.length/SR,2), 'seconds', round(20*np.log10(np.max(abs(x))),1),
              'peak dBFS', len(data), 'bytes', flush=True)


def ridge():
    # 晴岚 · 琴先起句，箫接尾音。第二段在高八度展开，末句只余空弦。
    s = Score(68,24)
    roots = 'd b a d b a e d g d b a g a d b g e a d b a e d'.split()
    for i,key in enumerate(roots):
        t=i*4
        s.voice(t, '-'+key, 'qin', .71)
        if i not in (3,7,15,23):
            s.voice(t+.17,'-'+key,'bow',.15,4.7)
        if i%4==1:
            s.voice(t+1.75,key,'harmonic',.32)
    phrases = [
        'a:.5 D:.5 ~F:1.5 E:.5 D', 'b:1.5 a:.5 D:1.5', 'f:1.5 a:1.5 b', 'D:2 . a:.5 b:.5',
        'D:.75 E:.25 F:2 E:.5 D:.5', 'a:2 .:.5 f:.5 e', 'e b:.5 D:.5 E:1.5', 'd:.5 a:.5 D:2',
        'g:1.5 D:1.5', 'a:.5 D:.5 F:1.5 E:.5 D', 'f b:2', 'a:.5 D:.5 ~E:2',
        'D F:.5 A:.5 B:1.5', 'A:.75 F:.25 ~E:1.5 D:.5 a', 'd:2 a D', 'b:2 . F',
        'g D:1.5 E:.5 F', 'b:.5 E:.5 D:1.5 b:.5 a', 'e:.5 a:.5 ~E:1.5 D:.5 b', 'd:1.5 f:.5 a:2',
        'b:.5 D:.5 ~F:1.5 E:.5 D', 'a:1.5 f:.5 e', 'b:1.5 a:.5 f e', 'd:2']
    for i,line in enumerate(phrases):
        s.line(i,line,'qin',.86 if i in (0,1,4,5,12,13,20,21,22) else .51)
    for i,line in [(1,'.:2.5 D:.5 E'),(2,'F:1.5 A:.5 F E'),(3,'D:2.6'),
                   (6,'.:.5 E:.5 F E:.5 D:.5 b'),(7,'D:2.7'),
                   (8,'. D:.5 E:.5 F A'),(9,'B:1.5 A:.5 F:1.75'),
                   (10,'A:.75 B:.25 +D A F'), (11,'E:2.5 . D:.5'),
                   (14,'F:1.5 A:.5 B A'),(15,'F:2 .:.5 E:.5 D'),
                   (16,'B:.75 A:.25 F A:1.5'),(17,'F:.5 E:.5 D:2 E:.5 F:.5'),
                   (18,'E:1.5 D:.5 b a'),(19,'D:2.8'), (22,'b a:1.7'),(23,'d:2.5')]:
        s.line(i,line,'xiao',.299 if i<20 else .207)
    for i in [2,10,15,19]:
        s.cascade(i*4+2.85, 'a b D F A', .094, 'zheng', .265)
    for i,key in [(3,'+D'),(7,'A'),(12,'+F'),(18,'A'),(23,'D')]:
        s.voice(i*4+.31,key,'harmonic',.34)
    return s, 3.65,.305


def river():
    # 兰舟 · 三拍的摇橹节奏，筝和笛轮流主奏，水面上留出两小节的空隙。
    s = Score(77,32,3)
    bass = [('d','a','D'),('a','E','A'),('b','F','B'),('f','a','D'),
            ('g','D','A'),('d','a','F'),('e','b','E'),('a','E','a')]
    order = [0,1,2,3,4,5,6,7, 0,4,2,1,4,5,7,0, 2,3,4,5,6,0,4,7, 0,1,2,3,4,6,7,0]
    for i,c in enumerate(order):
        t = i*3
        root, fifth, extra = bass[c]
        s.voice(t,'-'+root,'qin',.69)
        if i in (7,15,23,31):
            continue
        s.voice(t+.5,fifth,'zheng',.34)
        s.voice(t+1,extra,'zheng',.27)
        if i%3:
            s.voice(t+2.04,root,'qin',.36)
            s.voice(t+2.48,fifth,'zheng',.28)
        if i in range(8,30):
            s.voice(t,'-'+root,'bow',.123,3.2)
    phrases = [
        'D:.5 E:.5 F A', 'E:1.5 D:.5 b', 'D:.5 E:.5 ~F:.75 A:.25 F', 'D:1.75',
        'b:.5 D:.5 E F', 'A:1.25 F:.25 E:.5 D', 'b:.75 D:.25 E b', 'a:1.75',
        'F:.5 A:.5 +D:1.5', 'B:.5 A:.5 F E', 'F:.75 A:.25 B:1.5', 'A:1.75',
        '+D A:.5 F:.5 D', 'F:1.5 E:.5 D', 'b:.5 a:.5 ~E:1.5','D:2',
        'b:.5 D:.5 F B', 'A:.75 F:.25 D:1.5', 'D:.5 F:.5 A B', '+D:1.5 B:.5 A',
        'F:.5 E:.5 b:.5 D:.5 E', 'F:1.5 E:.5 D', 'b:.5 D:.5 F E','a:1.75',
        'D:.5 E:.5 F A', 'E:1.5 D:.5 b', 'D:.5 E:.5 ~F:.75 A:.25 F', 'D:2',
        'B:.5 A:.5 F D', 'b:.5 D:.5 ~E:1.5', 'a E:.5 D:.5 b', 'D:2']
    for i, line in enumerate(phrases):
        if i in range(8,16) or 20<=i<24 or 26<=i<30:
            s.line(i,line,'dizi',.283)
        else:
            s.line(i,line,'zheng',.605)
    for i in (3,7,15,23,27):
        s.cascade(i*3+2.36, 'a b D E F A B', .072, 'zheng', .267)
    for i in (6,12,17,28):
        s.voice(i*3+1.8,'+D','harmonic',.22)
    return s, 3.05,.278


def grotto():
    # 石泉 · 低埙与疏落的泛音，一问一答，回声较深。
    s = Score(57,20)
    for i,k in enumerate('b a d e b f e b d a b f e d a b e a f b'.split()):
        s.voice(4*i,'-'+k,'qin',.74)
        if i%4 != 3:
            s.voice(4*i,'-'+k,'bow',.169,4.3)
    for i,line in enumerate([
        'b:.75 ~D:.75 F:1.5 E', 'a:1.5 . D:.5 E', 'd a:.5 b:.5 D:2', 'e:2 b:2',
        'b:1.5 D:.5 ~F:1.5', 'a:.5 D:.5 F:1.5 A:.5 F', 'e:1.5 b D', 'b:2',
        'a:.75 D:.25 F:.5 A:.5 B:2', 'A F:.75 E:.25 D:1.5', 'b:1.5 D:.5 ~F:2', 'f:1.25 a:.5 D:2',
        'e:1.5 b:.5 D E', 'd a:1.5 b', 'a:1.5 D:.5 ~E:2', 'b:2',
        'E:1.5 D:.5 b:.5 a:.5 f', 'e a:1.5 D', 'f a:.5 b:.5 ~D:1.5', 'b:1.75']):
        s.line(i,line,'qin', .74 if i%4 < 2 else .47)
    for i,line in [(1,'.:2 a b'),(2,'D:1.5 E:.5 D b'),(3,'a:2.4'),
                   (6,'.:.5 b:.5 D:1.5 b:.5 a'),(7,'b:2.5'),
                   (10,'D E F:1.6'),(11,'A:1.5 F E:.5 D'),
                   (12,'b D:1.5 E:.5 F'),(13,'D:2.4'),(14,'a b:.5 D:.5 b:1.5'),
                   (15,'f:2.7'),(18,'D:1.5 b:.5 a f'),(19,'b:2')]:
        s.line(i,line,'xun',.35)
    for t,key in [(1.5,'+F'),(3.35,'B'),(7.7,'+E'),(14,'B'),(20,'+D'),(21.5,'B'),(27,'F'),
                  (31,'+F'),(40.6,'B'),(48,'+E'),(49.5,'+D'),(52,'B'),(59,'F'),(62,'+F'),(75,'B')]:
        s.voice(t,key,'harmonic',.29)
    return s, 5.4,.431


def cloister():
    # 松庭 · 低琴为主，钟声只落在相隔较远的句尾。
    s = Score(62,24)
    for i,k in enumerate('d d b a f b e d g d b f g a b d g a d b e a d d'.split()):
        s.voice(4*i,'-'+k,'qin',.64)
        if i not in (3,7,15,19,23):
            s.voice(4*i-.23,'-'+k,'bow',.132,4.5)
    for i,line in enumerate([
        'd:.5 a:.5 ~D:2 b', 'a:1.5 f:.5 e d', 'f a:.5 b:.5 D:1.5', 'a:2',
        'f:.5 a:.5 ~D:1.5 E:.5 F', 'b:1.5 a:.5 f', 'e b:.5 D:.5 E:1.5', 'd:2',
        'g:1.5 D:1.5 b', 'd a F:1.5', 'b:1.5 f:.5 a', 'f D:1.5 a',
        'g:.5 D:.5 ~F:1.5 A:.5 B', 'A:1.5 F:.5 E D', 'b D:.5 E:.5 F:1.5', 'D:2',
        'D F:.75 A:.25 F:1.5', 'E:1.25 D:.75 b a', 'd:.5 a:.5 D:1.5 f', 'b:2',
        'e b:.5 D:.5 ~E:1.5', 'a:1.5 f:.5 e d', 'd:.5 a:.5 ~D:1.75 b:.5 a:.5', 'd:2']):
        s.line(i,line,'qin',.76 if i not in range(8,12) else .44)
    for i,line in [(2,'. D E D'),(3,'a:2.6'),(8,'D:1.5 E:.5 F A'),
                   (9,'F:1.5 .:.5 E D'),(10,'b:.75 D:.25 F:1.5 D:.5 b'),
                   (11,'a:2.65'),(17,'.:2 b D'),(18,'F:1.5 E:.5 D b'),
                   (19,'a:2.6'),(20,'b:1.5 a:.5 f e'),(21,'d:2.5')]:
        s.line(i,line,'xiao',.255)
    for i,key in [(0,'a'),(31,'D'),(63,'a'),(88,'d')]:
        s.voice(i+.35,key,'bronze',.125)
    for i,key in [(3,'A'),(6,'B'),(7,'+D'),(11,'A'),(15,'+F'),(19,'A'),(23,'D')]:
        s.voice(i*4+.43,key,'harmonic',.344)
    return s,4.65,.354


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for index, piece in enumerate([ridge, river, grotto, cloister]):
        if len(sys.argv)>1 and piece.__name__ not in sys.argv[1:]:
            continue
        rng = np.random.default_rng(1613+index)
        score, seconds, mix = piece()
        score.render(piece.__name__, seconds, mix)

