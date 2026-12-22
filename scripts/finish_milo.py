"""Finish the original 30 fps picture with the supplied narration, Foley and timed captions."""
from pathlib import Path
import json, sys, subprocess, re
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
from PIL import ImageFont
# The Remotion JPEG picture is full-range BT.601. Deliver tagged, limited-range Rec.709.
GRADE=("scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,"
       "format=yuv420p,setsar=1,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709")

root=Path(__file__).resolve().parents[1]
v=root/'voice'/'milo'
out=root/'out'/'milo'
out.mkdir(parents=True,exist_ok=True)
audio=root/'audio'/'milo'
audio.mkdir(parents=True,exist_ok=True)
words=json.loads((v/'words_clean.json').read_text(encoding='utf8'))
captions=v/'captions.ass'
frames=1890
def stamp(t):
    cs=round(t*100)
    return f'0:{cs//6000:02d}:{cs//100%60:02d}.{cs%100:02d}'

def write_captions():
    cuts=[0,3,5,7,10,12,14,16,18,20,22,24,26,28,30,32,34,36,38,40,43,45,48,50,52,55,57,59,61,63,66,67,69,70,72,74,76,77,79,81,84,85,87,90,93,95,97,100,101,103,105,107,110,112,114,116,118,121,123,125,127,129,131,133,134,136,138,140,142,144,146,148,150,152,154,155,157,159,161,163,165,167,169,171,173,175,177,178,181,184,186,188,191,193,195,198,200,202,204,207,209,211,214,216,219]
    assert len(words)==219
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
        # Leave clearance for the falling props, card and vault ledger.
        margin=474 if 43<=a<55 or 103<=a<129 or 142<=a<178 else 573
        if 72<=a<79: margin=2077  # Newsprint drops through the lower third.
        if 90<=a<97: margin=2077   # Leave the entire rising banknote visible.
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
    def tap(f,p,a):
        tone(f,p,.118,a,p*2.72,5.3,"spring")
        tone(f+.44,p*1.45,.077,a*.43,-p*.58,5.1,"spring tail")
    def ring(f,p=870,a=.35):
        tone(f,p,.62,a,-.65,5.8,"coin",.08)
        tone(f+.19,p*1.46,.44,a*.395,-.6,5.8,"coin rim",.05)
        tone(f+.57,p*.61,.33,a*.46,0,6.3,"brass bell",.22)
    def wood(f,level=.72):
        for p,a in [(132,1),(224,.63),(473,.22)]:
            tone(f,p,.235,a*level,-p*.43,8.2,"counter knock",.16)
        airy(f,.052,935,level*.22,"wood transient")
    def tinkle(f,p,level):
        for rate_mul,amp in [(1,.65),(1.474,.38),(2.133,.17)]:
            tone(f,p*rate_mul,.29,level*amp,-3,6.7,"cutlery",.03)
    def card(f,gain=.073):
        airy(f,.139,1520,gain,"card edge")
        airy(f+.71,.086,714,gain*.87,"card flutter")
    def beep(f,p=1227,level=.212):
        t=np.arange(round(.115*rate))/rate
        add(f,level*np.sin(t*2*np.pi*p)*np.sin(np.pi*t/.115)**.6,"reader")
    # Kitchen, loose flatware, dad's money, head shake.
    airy(0,.248,668,.102,"drawer rails")
    for f,a in [(1,.53),(7,.72),(15,.37),(26,.41),(38,.28),(52,.32),(73,.5)]:
        wood(f,a)
    for f in (5,9,16,19.8,31,33.3,40):
        tinkle(f,780+rng.uniform(0,578),.39)
    for f in (91,99,108,115,155):card(f,.054)
    ring(109,741,.211)
    for f in (173,181,189):
        airy(f,.15,471,.073,"head turn")
    wood(210,.28)
    # Christmas and the gift. Carry the first reader tone to the return.
    airy(236,.338,706,.104,"flashback")
    wood(255,.33)
    airy(255,.315,726,.081,"box lid")
    for f,p in [(262,987),(267,1244),(272,1480),(283,1975),(294,1480)]:
        ring(f,p,.194)
    card(321)
    beep(346,1227,.173)
    airy(372,.309,846,.094,"toss")
    card(381)
    wood(396,.5)
    card(407)
    airy(410,.454,1432,.042,"card against cabinet")
    tone(414,575,.646,.221,-438,2.83,"slip")
    wood(443,.355)
    tone(487,249,.221,.332,-181,4.44,"shrug")
    # Flip the calendar, turn the newspaper and make the bet.
    for f in [503,507,512,518,525,537,593,611]:
        airy(f,.187,1414,.056,"paper")
    airy(567,.352,425,.059,"news reaction")
    wood(682,.392)
    for f in (774,786,794,820):card(f,.054)
    ring(797,996,.221)
    wood(848,.549)
    airy(847,.098,981,.089,"hand slap")
    # Pull and drop, then the fork, three distinct AA cells and the green card.
    airy(856,.764,581,.11,"drawer rails")
    for f in (862,875,881): wood(f,.29)
    airy(886,.551,337,.092,"fall")
    wood(904,.855)
    tone(904,102,.45,.562,-49,5.23,"body of drawer")
    wood(908,.472)
    for f in (905,907,911,937,940,943,946):
        tinkle(f,983+(f%4)*119,.533 if f>=937 else .293)
    for i,f in enumerate([959,966,975]):
        wood(f,.388)
        tone(f,528+183*i,.162,.383,-105,4.47,"battery")
        tinkle(f+2,749+106*i,.263)
    for f in (988,995,1001):card(f,.046)
    ring(1008,1108,.314)
    card(1052,.065)
    beep(1079)
    # The quiz. Spin up the cards, click twice, then a drawerful of coins.
    airy(1092,.556,406,.102,"vault")
    for f in [1106,1116,1127,1138,1149,1160,1171]:
        card(f,.035)
        tone(f,267,.127,.167,51,5.3,"dial")
    for f,p in [(1206,336),(1227,484)]:
        tap(f,p,.381)
        ring(f,p*2,.178)
    airy(1242,.36,366,.096,"reveal")
    wood(1251,.719)
    tone(1251,142,.499,.579,-96,4.3,"vault latch")
    for f in range(1259,1315,4):
        ring(f,rng.uniform(855,1445),rng.uniform(.122,.197))
    for i,f in enumerate([1341,1347,1353,1359,1365,1399,1410,1420]):
        tap(f,260+61*i,.193)
    for j,f in enumerate([1468,1479,1490,1502]):
        ring(f,747+j*87,.197)
        wood(f,.196)
    wood(1529,.617)
    airy(1530,.079,1443,.082,"stamp")
    # Hold back under the question. The balance and the exchanged bill answer it.
    card(1562)
    ring(1591,981,.217)
    for f in [1637,1654,1671]:
        tone(f,967,.078,.177,-168,3.7,"checking")
    beep(1682,1227,.181)
    ring(1685,1480,.246)
    airy(1752,.215,657,.059,"open palm")
    for f in [1787,1793,1803,1811]:
        card(f,.057)
    wood(1819,.424)
    tone(1820,399,.401,.284,-297,3.9,"lost bet")
    ring(1868,711,.173)
    fx=sosfilt(butter(5,2480,fs=rate,output="sos"),fx)
    # Compare RMS over active 100 ms sound windows, leaving gaps silent.
    def peak_active(y):
        windows=np.mean(y.reshape(-1,4800)**2,axis=1)**.5
        return np.percentile(windows[windows>.018*windows.max()],85)
    fx*=peak_active(voice)*10**(-10.9/20)/peak_active(fx)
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

def finish(picture,kitchen=None):
    probe=json.loads(subprocess.check_output(["ffprobe","-v","error","-select_streams","v:0",
        "-show_streams","-of","json",str(picture)]))["streams"][0]
    assert (probe["width"],probe["height"],probe["r_frame_rate"],int(probe["nb_frames"]))==(1080,1920,"30/1",frames)
    assert probe.get("color_range")=="pc" and probe.get("color_space") in ("bt470bg","smpte170m"),probe
    final=out/'milo_vs_starbucks.mp4'
    k=1
    while final.exists():
        k+=1
        final=out/f'milo_vs_starbucks_v{k}.mp4'
    cmd=["ffmpeg","-v","error","-n","-i",str(picture),"-i",str(audio/'mix.wav')]
    filters=GRADE+",ass=voice/milo/captions.ass"
    if kitchen is None:
        cmd+=["-map","0:v:0","-map","1:a:0","-vf",filters]
    else:
        # A shot revision can replace frames 660..913 without re-encoding
        # the full picture master or moving any word or Foley cue.
        segment=json.loads(subprocess.check_output(["ffprobe","-v","error","-select_streams","v:0",
            "-show_streams","-of","json",str(kitchen)]))["streams"][0]
        assert int(segment['nb_frames'])==254
        assert all(segment[k]==probe[k] for k in ("width","height","r_frame_rate","color_range","color_space"))
        graph=("[0:v]split=2[a][b];"
            "[a]trim=end_frame=660,setpts=PTS-STARTPTS[open];"
            "[2:v]setpts=PTS-STARTPTS[bet];"
            "[b]trim=start_frame=914,setpts=PTS-STARTPTS[spill];"
            "[open][bet][spill]concat=n=3:v=1:a=0,settb=1/30,setpts=N,"+filters+"[v]")
        cmd+=["-i",str(kitchen),"-filter_complex",graph,"-map","[v]","-map","1:a:0","-r","30"]
    subprocess.run(cmd+[
        "-c:v","libx264","-threads","8","-crf","16","-preset","fast","-pix_fmt","yuv420p",
        "-c:a","aac","-b:a","192k","-ar","48000","-movflags","+faststart",str(final)],cwd=root,check=True)
    print(final)
    subprocess.run([sys.executable, root / "teamwork/scripts/short_learning.py",
                    "--video", final, "--project", "milo", "--profile", "day",
                    "--at", "9", "111", "280", "428", "632", "694", "789", "849", "877", "904", "1007", "1079", "1251", "1683", "1818"], check=True)
    return final
if __name__=="__main__":
    write_captions()
    synthesize()
    if len(sys.argv)>1:
        finish(Path(sys.argv[1]).resolve(),Path(sys.argv[2]).resolve() if len(sys.argv)>2 else None)
