"""Create two original covers, an optional subtitle track and upload copy for this Short."""
import json
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
if __package__:
    from .popcorn_grade import GRADE
else:
    from popcorn_grade import GRADE

root=Path(__file__).resolve().parents[1]
out=root/"out"/"popcorn"
out.mkdir(parents=True,exist_ok=True)
words=json.loads((root/"voice"/"popcorn"/"words_clean.json").read_text(encoding="utf8"))

def srt_time(s):
    sec,ms=divmod(round(s*1000),1000)
    return f"00:00:{sec:02d},{ms:03d}"

def subtitles():
    breaks=[0,5,10,17,22,25,30,36,41,45,52,56,61,67,70,74,78,82,86,91,97,100,105,111,116,122,127,133,140,146]
    events=[]
    for i,(a,b) in enumerate(zip(breaks,breaks[1:]),1):
        phrase=" ".join(w["w"] for w in words[a:b])
        if a==70 or a==97: phrase='"'+phrase+'"'
        first=words[a]["s"]
        last=min(words[b]["s"] if b<len(words) else 49.8,words[b-1]["e"]+.21)
        events.append(f"{i}\n{srt_time(first)} --> {srt_time(last)}\n{phrase}\n")
    (out/"popcorn.srt").write_text("\n".join(events),encoding="utf8")
    (out/"post_text.txt").write_text(
        "Title\nWhy Nobody Bought the $7.50 Popcorn\n\n"
        "Description\nSmall for $4, medium for $7.50, or large for $8. Which would you pick? "
        "The popcorn seller in this story has a reason to keep the one size nobody orders. "
        "It's a quick illustration of the decoy effect.\n\n"
        "#Shorts #DecoyEffect #Psychology #Animation\n\n"
        "Tags\npopcorn, decoy effect, consumer psychology, pricing, animated story, economics\n",
        encoding="utf8")

def cover(video,frame,name,kicker,headline):
    # Draw from the caption-free picture master. Keep the price comparisons in view.
    lines=["""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Title,Arial Black,136,&H00FFFFFF,&H00FFFFFF,&H00190922,&H850D0924,-1,0,0,0,100,100,1,0,1,9,6,5,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"""]
    def emit(layer,content):
        lines.append(f"Dialogue: {layer},0:00:00.00,0:01:00.00,Title,,0,0,0,,{content}")
    def polygon(color,vertices):
        p="m "+' l '.join(f"{px} {py+100}" for px,py in vertices)
        emit(0,r"{\pos(0,0)\an7\bord0\shad0\1c&H"+color+r"&\p1}"+p+r"{\p0}")
    polygon("240E26",[(25,1510),(1051,1470),(1017,1611),(1059,1722),(51,1761),(84,1641)])
    polygon("5BD7FF",[(32,1495),(1040,1457),(1007,1599),(1044,1702),(48,1741),(91,1612)])
    polygon("3920AC",[(49,1509),(1021,1471),(990,1599),(1026,1688),(69,1725),(110,1611)])
    emit(1,r"{\pos(540,1566)\fs101\frz2.1\1c&H53E9FF&\bord11}"+kicker)
    emit(1,r"{\pos(545,1700)\fs"+str(184 if name=="A" else 158)+r"\frz2.1\bord10}"+headline)
    with TemporaryDirectory() as temp:
        Path(temp,"cover.ass").write_text('\n'.join(lines),encoding="utf8")
        subprocess.run(["ffmpeg","-loglevel","error","-y","-ss",str(frame/30),"-i",str(video),
            "-vf",GRADE+",scale=1080:1920:flags=lanczos,ass=cover.ass","-frames:v","1","-q:v","2",
            str(out/f"thumb_{name}.jpg")],cwd=temp,check=True)
        assert (out/f"thumb_{name}.jpg").is_file()

if __name__=="__main__":
    subtitles()
    if len(sys.argv)>1:
        pic=Path(sys.argv[1]).resolve()
        cover(pic,1198,"A","WHY","$7.50?")
        cover(pic,1011,"B","DON'T","ERASE IT!")
