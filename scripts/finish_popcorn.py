"""Finish the original 30 fps picture with the supplied narration, Foley and timed captions."""
from pathlib import Path
import json, sys, subprocess, re
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
from PIL import ImageFont
if __package__:
    from .popcorn_grade import GRADE
else:
    from popcorn_grade import GRADE

root=Path(__file__).resolve().parents[1]
v=root/'voice'/'popcorn'
out=root/'out'/'popcorn'
out.mkdir(parents=True,exist_ok=True)
audio=root/'audio'/'popcorn'
audio.mkdir(parents=True,exist_ok=True)
words=json.loads((v/'words_clean.json').read_text(encoding='utf8'))
captions=v/'captions_2k.ass'
frames=1494
def stamp(t):
    return f'0:00:{t:05.2f}'

def write_captions():
    cuts=[0,2,4,5,7,8,10,12,14,16,17,19,21,22,23,25,27,30,32,33,36,37,38,39,41,43,45,47,49,52,54,55,56,58,60,62,64,66,67,69,70,72,74,76,78,80,82,84,85,86,88,90,92,94,96,97,99,100,101,102,103,105,106,107,109,111,113,115,116,118,121,122,124,126,127,129,131,133,135,137,138,140,142,144,len(words)]
    assert len(words)==146
    lines=[r"""[Script Info]
ScriptType: v4.00+
PlayResX: 1440
PlayResY: 2560
WrapStyle: 2
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Arial Black,128,&H00FFFFFF,&H00FFFFFF,&H00180F14,&H96000000,-1,0,0,0,100,100,1.25,0,1,9.33,5.33,2,80,80,573,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"""]
    font=ImageFont.truetype('C:/Windows/Fonts/ariblk.ttf',128)
    text=[w['w'].upper().strip('.,') for w in words]
    for a,b in zip(cuts,cuts[1:]):
        plain=' '.join(text[a:b])
        fs=min(133,int(128*1240/max(1,font.getlength(plain))))
        # Drop captions below the board for price comparisons.
        margin=375 if (a<41 or 56<=a<67 or 78<=a<86 or 111<=a<146) else 573
        if a<4 or 10<=a<16: margin=766
        if a==14: margin=886
        if a==4 or 58<=a<67: margin=344
        if a==56: margin=805
        if 116<=a<122: margin=831
        if 137<=a<140: margin=940
        end=min(words[b-1]['e']+.28,words[b]['s'] if b<len(words) else frames/30)
        # Keep moving signage from bleeding into the words in the lower third.
        width=round(font.getlength(plain)*fs/128*.753+len(plain)*1.25+88)
        x=720-width//2
        y=2560-margin-fs//2-5
        h=round(fs*.44+10)
        path=f'm 20 0 l {width-20} 0 b {width-9} 0 {width} 9 {width} 20 l {width} {2*h-20} b {width} {2*h-9} {width-9} {2*h} {width-20} {2*h} l 20 {2*h} b 9 {2*h} 0 {2*h-9} 0 {2*h-20} l 0 20 b 0 9 9 0 20 0'
        shape=r'{\an7\pos(%d,%d)\bord0\shad0\1c&H210F26&\1a&H18&\p1}'%(x,y-h)
        lines.append(f'Dialogue: 0,{stamp(words[a]["s"])},{stamp(end)},Cap,,0,0,0,,{shape}'+path)
        for j in range(a,b):
            start=words[j]['s']
            stop=words[j+1]['s'] if j+1<b else end
            assert stop>start
            title=' '.join((r'{\c&H00F5FF&}'+text[k]+r'{\c&HFFFFFF&}') if k==j else text[k] for k in range(a,b))
            pop=r'{\fs%d\fscx107\fscy107\t(0,70,\fscx100\fscy100)}'%fs
            lines.append(f'Dialogue: 1,{stamp(start)},{stamp(stop)},Cap,,0,0,{margin},,{pop}{title}')
    captions.write_text('\n'.join(lines)+'\n',encoding='utf8')


def synthesize():
    # All cue times are exact picture frames. Nothing shifts speech.
    rate,x=wavfile.read(v/'voice.wav')
    assert rate==48000
    n=frames*rate//30
    assert 0<=n-len(x)<rate//30
    voice=np.pad(x.astype('float64')/32768.,(0,n-len(x)))
    fx=np.zeros(n)
    rng=np.random.default_rng(314)
    cues=[]
    def add(f,y,name):
        i=round(f*rate/30)
        ncopy=min(len(y),n-i)
        fx[i:i+ncopy]+=y[:ncopy]
        cues.append((f,name))
    def tone(f,pitch,length,gain,bend=0,decay=10,name="pop",partial=.15):
        t=np.arange(int(rate*length))/rate
        angle=2*np.pi*(pitch*t+.5*bend*t*t/length)
        amp=(1-np.exp(-t*1024))*np.exp(-t*decay/length)
        add(f,gain*amp*(np.sin(angle)+partial*np.sin(2.013*angle)),name)
    def airy(f,length,hz,gain,name):
        t=np.arange(int(rate*length))/rate
        filt=butter(4,[max(100,hz*.36),hz*1.4],btype='bandpass',fs=rate,output='sos')
        cloth=sosfilt(filt,rng.normal(size=len(t)))
        add(f,gain*cloth/np.std(cloth)*np.sin(t*np.pi/length)**2,name)
    def corn(f,p,a):
        tone(f,p,.118,a,p*2.72,5.3,"kernel")
        tone(f+.44,p*1.45,.077,a*.43,-p*.58,5.1,"kernel tail")
    def ring(f,p=870,a=.35):
        tone(f,p,.62,a,-.65,5.8,"coin",.08)
        tone(f+.19,p*1.46,.44,a*.395,-.6,5.8,"coin rim",.05)
        tone(f+.57,p*.61,.33,a*.46,0,6.3,"brass bell",.22)
    def wood(f,level=.72):
        for p,a in [(132,1),(224,.63),(473,.22)]:
            tone(f,p,.235,a*level,-p*.43,8.2,"counter knock",.16)
        airy(f,.052,935,level*.22,"wood transient")
    for f in [3,6.1,9.6,13,18,27,36,617,623,628,633,1395,1399,1407,1410]:
        corn(f,235+rng.random()*295,.32+rng.random()*.37)
    for f,g in [(42,.088),(101,.085),(198,.114),(294,.066),(346,.094),(393,.118),
                (546,.084),(586,.092),(704,.127),(812,.094),(912,.114),(991,.108),
                (1054,.156),(1160,.112),(1366,.098),(1420,.099)]:
        airy(f,.353,468,g,"movement")
    for f in [112,203,311,352,427,465,478,537,647,661,881,928,1003,1043,1102,1158,1331,1435]:
        wood(f,.71 if f in [647,1003,1435] else .487)
    for f in [71,78,84]:
        tone(f,381,.20,.285,-216,4.9,"refusal")
    for f in [151,156,160,172,179,186,191,1081,1125,1144,1396,1403,1410,1415]:
        ring(f,712+rng.uniform(0,364),.192)
    for f,p in [(318,667),(366,840),(416,846),(448,972),(555,1045),(659,745),(1188,1035),(1221,823),(1250,988),(1461,880),(1476,1175)]:
        ring(f,p,.345)
    for f in [411,440,475,503,517,551,601,637,852,872,1098,1143,1327]:
        airy(f,.15,1330,.075,"paper rustle")
    for f in [509,515,519]:
        ring(f,1056+rng.random()*215,.15)
    for f in [743,750,756]:
        tone(f,248,.128,.285,156,5.2,"laugh bob")
    for f in [862,879,897]:
        tone(f,1165,.082,.142,-134,3.3,"clock tick")
    for f in [959,972,986]:
        airy(f,.145,1203,.109,"chalk brush")
    wood(1004,.76)
    tone(1005,191,.31,.39,-77,6.2,"sudden stop")
    airy(1012,.145,502,.08,"sleeve recoil")
    fx=sosfilt(butter(5,2320,fs=rate,output="sos"),fx)
    # Compare RMS over active 100 ms sound windows, leaving gaps silent.
    def peak_active(y):
        windows=np.mean(y.reshape(-1,4800)**2,axis=1)**.5
        return np.percentile(windows[windows>.018*windows.max()],85)
    fx*=peak_active(voice)*10**(-10.0/20)/peak_active(fx)
    # Light compression of transient peaks only. The voice retains its original duration.
    mix=voice+fx
    mix=np.sign(mix)*np.where(abs(mix)>.44,.44+.125*np.tanh((abs(mix)-.44)/.125),abs(mix))
    wavfile.write(audio/'foley.wav',rate,fx.astype('float32'))
    wavfile.write(audio/'pre.wav',rate,mix.astype('float32'))
    (audio/'cues.tsv').write_text("frame\tsound\n"+''.join(f'{t:.2f}\t{sound}\n' for t,sound in sorted(cues)))
    def measure(fn):
        p=subprocess.run(["ffmpeg","-hide_banner","-i",str(fn),"-af","ebur128=peak=true","-f","null","-"],stderr=subprocess.PIPE,text=True,check=True)
        data=p.stderr.split("Summary:")[-1]
        return [float(re.search(pat,data).group(1)) for pat in (r"I:\s*([-\d.]+) LUFS",r"Peak:\s*([-\d.]+) dBFS")]
    before,_=measure(audio/'pre.wav')
    delta=-14.5-before
    for _ in range(3):
        subprocess.run(["ffmpeg","-v","error","-y","-i",str(audio/'pre.wav'),"-af",
        f"volume={delta:.3f}dB,alimiter=limit=0.782:attack=4:release=60:level=false:latency=true",
        "-ar","48000","-c:a","pcm_s24le",str(audio/'mix.wav')],check=True)
        loud,peak=measure(audio/'mix.wav')
        print("Mix",loud,"LUFS",peak,"dBTP")
        if abs(loud+14.5)<.15:break
        delta+=-14.5-loud
    assert -15<=loud<=-14 and peak<=-1.0
    print('Voice samples',len(x),'Output samples',n,'Cues',len(cues))

def finish(picture):
    final=out/'popcorn_decoy_2k.mp4'
    k=1
    while final.exists():
        k+=1
        final=out/f'popcorn_decoy_2k_v{k}.mp4'
    subprocess.run(["ffmpeg","-v","error","-n","-i",str(picture),"-i",str(audio/'mix.wav'),
        "-map","0:v:0","-map","1:a:0","-vf",GRADE+",ass=voice/popcorn/captions_2k.ass",
        "-c:v","libx264","-threads","8","-crf","16","-preset","fast","-pix_fmt","yuv420p",
        "-c:a","aac","-b:a","192k","-ar","48000","-movflags","+faststart",str(final)],cwd=root,check=True)
    print(final)
    subprocess.run([sys.executable, root / "teamwork/scripts/short_learning.py",
                    "--video", final, "--project", "popcorn", "--profile", "day",
                    "--at", "450", "647", "1003", "1146", "1198"], check=True)
    return final
if __name__=="__main__":
    write_captions()
    synthesize()
    if len(sys.argv)>1:
        finish(Path(sys.argv[1]).resolve())
