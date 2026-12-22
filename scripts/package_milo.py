"""Create two original covers, an optional subtitle track and upload copy for this Short."""
import json
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from PIL import ImageFont

root=Path(__file__).resolve().parents[1]
out=root/"out"/"milo"
out.mkdir(parents=True,exist_ok=True)
words=json.loads((root/"voice"/"milo"/"words_clean.json").read_text(encoding="utf8"))

def srt_time(s):
    sec,ms=divmod(round(s*1000),1000)
    return f"00:{sec//60:02d}:{sec%60:02d},{ms:03d}"

def subtitles():
    breaks=[0,5,10,16,18,22,26,30,36,43,48,55,59,61,67,72,77,79,84,90,93,100,101,105,110,114,118,123,129,134,138,142,144,146,152,156,161,167,171,175,178,181,186,193,198,204,209,214,219]
    events=[]
    for i,(a,b) in enumerate(zip(breaks,breaks[1:]),1):
        phrase=" ".join(w["w"] for w in words[a:b])
        if a in {16,22,84,93,100,193}: phrase='"'+phrase+'"'
        # Keep units, names and subjects together on narrow screens.
        line_breaks={30:34,48:52,61:63,84:87,93:97,123:125,146:150,156:159,161:165,186:191}
        if a in line_breaks:
            tokens=phrase.split()
            i2=line_breaks[a]-a
            phrase=" ".join(tokens[:i2])+"\n"+" ".join(tokens[i2:])
        first=words[a]["s"]
        last=min(words[b]["s"] if b<len(words) else 63.0,words[b-1]["e"]+.21)
        events.append(f"{i}\n{srt_time(first)} --> {srt_time(last)}\n{phrase}\n")
    (out/"milo.srt").write_text("\n".join(events),encoding="utf8")
    (out/"post_text.txt").write_text(
        "Title\nWhat Happens to the $1.50 Left on a Starbucks Gift Card?\n\n"
        "Description\nMilo’s dad offered him $2 to stop tearing apart the kitchen. "
        "His sister offered him a $20 bet. All for a Starbucks card with $1.50 left on it.\n\n"
        "Milo is fictional. The accounting is real. Starbucks reported $222.4 million in "
        "breakage revenue for fiscal 2025, rounded to $222 million in the video. "
        "It reported $200.4 million in company-operated store revenue from breakage and another "
        "$22 million in licensed store revenue from breakage. "
        "Starbucks estimates how much stored value will go unused across many cards. "
        "That estimate doesn’t erase the balance on an individual U.S. Starbucks Card.\n\n"
        "Would you have taken the $2?\n\n"
        "Sources\n"
        "Starbucks FY2025 Form 10-K, Note 1, Stored Value Cards\n"
        "https://www.sec.gov/Archives/edgar/data/829224/000082922425000114/sbux-20250928.htm\n"
        "U.S. Starbucks Card terms\nhttps://www.starbucks.com/terms/manage-gift-cards\n\n"
        "#Shorts #Starbucks #GiftCards #Animation\n\n"
        "Tags\nStarbucks, gift cards, breakage, forgotten money, animated story, MindDoodlers\n",
        encoding="utf8")

def cover(video,frame,name,kicker,headline):
    # Draw from the caption-free picture master. Keep faces and the green card above the ribbon.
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
        p="m "+' l '.join(f"{px} {py+10}" for px,py in vertices)
        emit(0,r"{\pos(0,0)\an7\bord0\shad0\1c&H"+color+r"&\p1}"+p+r"{\p0}")
    polygon("240E26",[(25,1510),(1051,1470),(1017,1611),(1059,1722),(51,1761),(84,1641)])
    polygon("5BD7FF",[(32,1495),(1040,1457),(1007,1599),(1044,1702),(48,1741),(91,1612)])
    polygon("364804",[(49,1509),(1021,1471),(990,1599),(1026,1688),(69,1725),(110,1611)])
    def fit_font(text,ceiling):
        font=ImageFont.truetype('C:/Windows/Fonts/ariblk.ttf',128)
        return min(ceiling,int(128*905/(font.getlength(text)*.77+len(text)*1.25)))
    emit(1,r"{\pos(540,1476)\fs"+str(fit_font(kicker,101))+r"\frz2.1\1c&H53E9FF&\bord11}"+kicker)
    emit(1,r"{\pos(545,1610)\fs"+str(fit_font(headline,184 if name=="A" else 167))+r"\frz2.1\bord10}"+headline)
    with TemporaryDirectory() as temp:
        Path(temp,"cover.ass").write_text('\n'.join(lines),encoding="utf8")
        subprocess.run(["ffmpeg","-loglevel","error","-y","-ss",str(frame/30),"-i",str(video),
            "-vf","scale=1080:1920:flags=lanczos,ass=cover.ass","-frames:v","1","-q:v","2",
            str(out/f"thumb_{name}.jpg")],cwd=temp,check=True)
        assert (out/f"thumb_{name}.jpg").is_file()

if __name__=="__main__":
    subtitles()
    if len(sys.argv)>1:
        pic=Path(sys.argv[1]).resolve()
        cover(pic,281,"A","WHERE’S MY","$1.50?")
        cover(pic,1810,"B","A $20","MISTAKE?")
