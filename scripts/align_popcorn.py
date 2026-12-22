import json,sys,subprocess,math
from pathlib import Path
from faster_whisper import WhisperModel
import soundfile as sf
v=Path(__file__).resolve().parents[1]/'voice'/'popcorn'
subprocess.run(['ffmpeg','-v','error','-y','-i',sys.argv[1],'-ar','48000','-ac','1',str(v/'voice.wav')],check=True)
a,sr=sf.read(v/'voice.wav')
print(len(a),sr,len(a)/sr,math.ceil(len(a)/sr*30))
model=WhisperModel("base.en",device="cpu",compute_type="int8",local_files_only=True)
segs,_=model.transcribe(str(v/'voice.wav'),word_timestamps=True,language="en",initial_prompt="A popcorn seller. Four dollars, seven dollars and fifty cents. The decoy effect.")
words=[dict(w=w.word.strip(),s=round(w.start,3),e=round(w.end,3)) for seg in segs for w in seg.words]
(v/'words.json').write_text(json.dumps(words,indent=2),encoding="utf8")
for i,w in enumerate(words): print(i,w["w"],round(w["s"]*30),round(w["e"]*30))
import re
transcript=(v/'Transcript.txt').read_text(encoding='utf8').split()
assert len(words)==len(transcript)==146
for word,t in zip(words,transcript):
    assert re.sub('[^a-z]','',t.lower())==re.sub('[^a-z]','',word['w'].lower())
    word['w']=t
# The recognizer included the pause after "that?" in "And". Verified against the audio waveform.
words[73]["e"]=26.803
words[74]["s"]=27.15
(v/'words_clean.json').write_text(json.dumps(words,indent=1),encoding='utf8')
