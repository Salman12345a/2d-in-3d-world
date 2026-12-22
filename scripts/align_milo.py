import json,sys,subprocess,math
from pathlib import Path
from faster_whisper import WhisperModel
import soundfile as sf
v=Path(__file__).resolve().parents[1]/'voice'/'milo'
subprocess.run(['ffmpeg','-v','error','-y','-i',sys.argv[1],'-ar','48000','-ac','1',str(v/'voice.wav')],check=True)
a,sr=sf.read(v/'voice.wav')
print(len(a),sr,len(a)/sr,math.ceil(len(a)/sr*30))
model=WhisperModel("base.en",device="cpu",compute_type="int8",local_files_only=True)
segs,_=model.transcribe(str(v/'voice.wav'),word_timestamps=True,language="en",initial_prompt="Milo. Starbucks gift card. A dollar fifty. Twenty bucks. Breakage.")
words=[dict(w=w.word.strip(),s=round(w.start,3),e=round(w.end,3)) for seg in segs for w in seg.words]
(v/'words.json').write_text(json.dumps(words,indent=2),encoding="utf8")
for i,w in enumerate(words): print(i,w["w"],round(w["s"]*30),round(w["e"]*30))
import re
transcript=(v/'Transcript.txt').read_text(encoding='utf8').split()

# The model split two compounds, substituted 'out' for 'at' and repeated
# fragments at two decoding boundaries. Keep the original waveform intact.
assert len(words)==224
for first,last in [(56,57),(151,152)]:words[first]['e']=words[last]['e']
words[82]['w']='at'
words[94]['s']=26.22
words[94]['e']=26.5
words[101]['e']=28.48
words[207]['s']=59.21
words=[w for i,w in enumerate(words) if i not in (57,108,152,222,223)]
assert len(transcript)==len(words)
for i,(w,s) in enumerate(zip(words,transcript)):
    norm=lambda txt: re.sub('[^a-z]','',txt.lower()).replace("couldve","couldhave")
    if norm(s)!=norm(w['w']) and i not in (56,149):raise ValueError((i,w,s))
    w['w']=s
    assert w['s']<w['e'] and (not i or words[i-1]['s']<w['s'])
(v/'words_clean.json').write_text(json.dumps(words,indent=1),encoding='utf8')
