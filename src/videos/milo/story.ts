import {track, smooth01 as ease, lerp, lerpV3, dialogueAt, type V3,type CamState,type Outfit,type ActorFrame,type Expr,type PartSpec,type MouthK} from "../../shorts_pbr";
import words from "../../../voice/milo/words_clean.json";
export const TOTAL=1890;
export const easeIn=(f:number,a:number,b:number)=>ease((f-a)/(b-a));
export const windowAt=(f:number,a:number,b:number,c:number,d:number)=>easeIn(f,a,b)*(1-easeIn(f,c,d));
export const pop=(f:number,a:number)=>f<a?0:Math.exp(-.137*(f-a))*Math.sin((f-a)*.604);
export const local=(f:number,keys:number[][])=>track(...keys.map(([a,b])=>[a,b] as [number,number]))(f);
export const PI=Math.PI, {sin,cos}=Math;
export const V=(x:number,y:number,z=.19):V3=>[x,y,z];
export const cuts=[0,240,316,365,400,450,503,660,914,1034,1096,1551,1890];
export const sets=['kitchen','home','cafe','kitchen','inside','kitchen','home','kitchen','spill','cafe','vault','cafe'];
export function scene(f:number){return sets[cuts.findIndex(x=>x>f)-1]??'cafe'}
export const impulse=(f:number)=>pop(f,7)+pop(f,121)*.4+pop(f,215)*.45+pop(f,283)*.26+pop(f,435)*.7+pop(f,855)+pop(f,904)*1.5+pop(f,1007)*.32+pop(f,1079)*.49+pop(f,1251)+pop(f,1528)*.55+pop(f,1683)*.72+pop(f,1818)*.6;
// Shot-local keys. Target, horizontal field at target depth, lateral offset, height, roll.
const moves:number[][][]=[
[[0,-.25,1.098,1.291,.33,.11,.38,-4],[10,-.23,1.14,1.25,.33,.02,.32,2],[29,-.13,1.06,1.86,.33,-.235,.44,0],
 [48,-.26,1.16,1.35,.31,-.11,.235,-2],[68,-.23,1.32,1.03,.12,.076,.148,1],
 [87,.19,1.18,2.06,.18,.25,.43,0],[113,.24,1.108,1.86,.19,-.076,.25,-2],
 [132,.686,1.3,1.065,.18,-.154,.062,0],[151,.747,1.335,1.025,.18,.007,.09,2],
 [172,-.224,1.32,1.202,.16,.244,.056,0],[196,-.273,1.36,1.04,.13,.093,.14,0],
 [213,-.244,1.412,.928,.096,-.051,.14,-2],[239,-.26,1.344,1.055,.11,-.145,.185,0]],
[[240,-.2,1.24,1.024,.21,-.189,.15,-2],[257,-.076,1.29,2.17,.14,-.31,.352,1],[274,.14,1.098,1.676,.32,.14,.36,0],[294,.187,1.167,1.007,.364,.099,.205,-2],[315,.195,1.115,.693,.38,-.055,.12,1]],
[[316,.1,1.131,.79,.48,-.02,.11,2],[333,.23,1.195,1.95,.25,.275,.237,0],[352,.144,1.063,1.201,.411,.005,.14,-2],[364,-.104,1.155,1.22,.383,-.14,.116,1]],
[[365,-.221,1.23,1.29,.25,.177,.19,-3],[382,-.136,1.135,1.39,.37,-.155,.446,0],[399,-.12,.864,.74,.501,-.055,.96,1]],
[[400,0,.843,1.64,0,.18,.87,3],[418,.067,.573,1.532,.01,-.2,.458,-3],[434,.017,.289,1.38,.14,-.311,.191,2],[449,.069,.055,1.076,.22,.226,.135,-2]],
[[450,-.208,1.144,1.391,.31,.151,.523,0],[470,-.265,1.21,1.202,.23,.07,.23,1],[486,-.26,1.375,.998,.114,-.13,.06,-3],[502,-.245,1.35,1.11,.11,-.18,.12,-1]],
[[503,-.224,1.37,1.094,.15,-.179,.18,0],[524,-.064,1.11,2.166,.11,-.34,.38,1],[550,-.217,1.084,1.242,.27,.061,.27,0],[583,-.205,1.038,.987,.343,.138,.11,-2],[611,-.263,1.29,1.415,.17,-.122,.122,0],[637,-.252,1.355,1.061,.124,-.204,.074,1],[659,-.24,1.357,1.16,.154,-.1,.147,-2]],
[[660,-.26,1.334,1.071,.156,-.11,.167,-1],[678,-.155,1.087,1.604,.31,.103,.385,1],[694,-.108,.894,1.13,.415,.256,.772,0],[711,-.26,1.261,1.172,.114,.115,.21,-2],[738,-.255,1.357,1.034,.125,-.103,.119,0],
 [764,.761,1.292,1.296,.134,-.224,.18,2],[782,.781,1.324,1.023,.116,-.08,.11,-2],[802,.685,1.206,1.278,.16,.104,.23,0],
 [825,.219,1.137,2.132,.146,.266,.225,0],[846,.206,1.129,1.97,.214,-.07,.226,1],[862,.169,1.18,2.02,.243,-.243,.362,-2],
 [882,-.151,1.074,1.647,.343,.208,.287,1],[894,-.093,.883,1.68,.55,.278,.72,3],[907,-.067,.379,1.834,.891,.15,1.18,-3],[913,-.055,.355,1.75,.974,.12,1.39,-1]],
[[914,-.22,.075,1.165,1.348,.12,1.887,1],[936,-.152,.09,1.106,1.39,.01,2.121,-3],[958,-.024,.07,1.216,1.376,-.118,2.235,1],[984,.042,.082,1.069,1.447,.059,2.134,0],[1007,.067,.113,.904,1.53,.024,1.823,-2],[1033,.058,.086,.535,1.516,-.054,1.191,1]],
[[1034,-.039,1.086,.712,.453,-.051,.112,1],[1050,.164,1.208,2.096,.221,-.234,.35,0],[1065,.32,1.07,1.545,.343,.128,.423,2],[1081,.117,.991,1.025,.489,.181,.41,-1],[1095,.155,1.028,.83,.49,.052,.19,0]],
[[1096,0,1.165,.8,.45,.063,.19,1],[1124,0,1.24,2.113,.109,.451,.221,-3],[1161,0,1.379,2.658,.068,-.385,.45,0],[1194,0,1.397,2.215,.223,-.177,.027,1],[1212,-.181,1.443,1.91,.25,.071,.18,-1],[1235,.028,1.433,2.122,.233,.142,.237,1],[1250,0,1.451,2.578,.181,0,.08,0],[1274,0,1.524,2.353,.28,-.067,.183,0],[1316,0,1.559,2.125,.312,.024,.044,0],
[1331,0,1.46,2.39,.151,.247,.31,1],[1365,-.127,1.283,2.191,.108,.387,.515,0],[1397,.051,1.238,1.954,.18,.053,.39,-1],[1421,.19,1.313,1.924,.123,-.245,.338,0],[1458,.026,1.244,2.287,.146,-.3,.26,2],[1488,.016,1.291,1.988,.173,.176,.25,0],[1515,.016,1.396,2.276,.082,.141,.19,0],[1535,0,1.44,2.102,.265,-.121,.142,-1],[1550,0,1.45,1.989,.273,.076,.067,0]],
[[1551,-.041,1.116,1.556,.36,.226,.251,2],[1577,-.042,1.103,.819,.44,-.048,.157,-1],[1609,-.048,1.161,1.075,.39,-.168,.255,0],[1629,.139,1.157,1.82,.272,.251,.452,-1],[1652,.114,1.03,1.11,.5,.095,.333,0],[1677,.118,1.031,.89,.504,-.116,.208,1],[1690,.121,1.03,.795,.493,-.02,.136,0],[1718,.124,1.095,1.023,.493,.102,.232,0],
[1743,.762,1.251,1.237,.155,.228,.192,-3],[1767,.642,1.167,1.358,.197,-.091,.249,2],[1787,.225,1.172,2.128,.261,-.23,.264,0],[1812,.184,1.134,1.765,.31,.071,.183,1],[1833,.22,1.177,2.001,.189,.196,.26,-1],[1852,.103,1.195,1.944,.198,-.12,.182,1],[1873,.07,1.23,1.796,.192,-.23,.19,-2],[1890,.11,1.223,2.0,.179,.066,.16,0]]
];
const camTrack=(keys:number[][])=>[1,2,3,4,5,6,7].map(i=>track(...keys.map(k=>[k[0],k[i]] as [number,number])));
const paths=moves.map(camTrack);
const alternate=camTrack([[0,-.14,.904,1.009,.515,.179,.604,3],[10,-.17,.97,1.168,.428,-.127,.495,-2],[26,-.191,1.147,1.627,.292,-.3,.404,0],[48,-.26,1.16,1.35,.31,-.11,.235,-2],[68,-.23,1.32,1.03,.12,.076,.148,1]]);
export function camera(f:number,alt=false):CamState{
 const k=alt&&f<=48?alternate:paths[Math.max(0,cuts.findIndex(c=>c>f)-1)];
 const [xx,yy,w,z,dx,dy,deg]=k.map(ch=>ch(f));
 const hit=impulse(f),x=xx+.006*sin(f*.087),y=yy+.008*cos(f*.084)+.018*hit;
 const dist=w/(1.125*Math.tan(19.5*PI/180));
 const side=dx+.024*sin(.102*f);
 return {look:[x,y,z],pos:[x+side,y+dy,z+Math.sqrt(Math.max(.05,dist*dist-side*side-dy*dy))],roll:(deg+hit*1.34)*PI/180,fov:39};
}
export const cardPos=(f:number):V3=>{
 if(f<316){const t=easeIn(f,257,286);return V(lerp(.39,.157,t),.877+.207*t+.126*sin(PI*t)+.02*pop(f,285),.382)}
 if(f<365)return V(.036-.214*easeIn(f,321,344),1.177-.047*easeIn(f,316,340)+.047*sin(f*.23),.652);
 if(f<450){const t=easeIn(f,373,397);return V(-.323+.229*t,1.158-.449*t+.338*4*t*(1-t),.324+.168*t)}
 if(f<1096){const t=easeIn(f,1048,1079);return V(-.057+.305*t,1.183-.228*t+.116*sin(t*PI),.618+.017*t)}
 return V(-.052-.283*easeIn(f,1612,1637),1.136+.048*cos(f*.115)+.023*pop(f,1584)-.164*easeIn(f,1613,1644),.42)
};
export const dough=(f:number):V3=>{
 const two=f<240;
 const t=two?easeIn(f,88,118):f<900?easeIn(f,786,801):easeIn(f,1796,1824);
 if(two)return V(.558-.414*t,.952+.14*t+.156*sin(PI*t)-.229*easeIn(f,152,179),.257);
 if(f<900)return V(.596-.205*t,.806+.399*t+.036*cos(.194*f)-.42*easeIn(f,819,837),.268);
 return V(-.09+.599*t+.059*easeIn(f,1830,1866),.831+.351*easeIn(f,1782,1800)+.118*sin(PI*t)+.029*easeIn(f,1833,1865),.329)
};
export const drawer=(f:number):V3=>{
 const start=f<240;
 const pull=start?windowAt(f,-12,8,53,76):f<505?windowAt(f,351,370,473,498):easeIn(f,855,880);
 const t=easeIn(f,881,904);
 return V(-.112+.033*sin(f*.41)*(start?pull:0),.717-.545*t*t+.09*sin(t*PI)+.086*Math.abs(pop(f,904))+.02*pop(f,7),.504+.189*pull+.443*t)
};
export const paper=(f:number):V3=>V(-.219+.04*sin(f*.11),.57+.504*easeIn(f,512,540)-.201*easeIn(f,593,626)+.022*sin(f*.155),.347);
export const sisterHand=(f:number):V3=>V(.299+.034*sin(f*.134),1.105+.022*cos(f*.138),.277);
const outfit={skin:"#fff8ea",pants:"#29213a",boots:"#392033",sleeves:"#30182a",build:"adult" as const};
const milo:Outfit={...outfit,hat:"caveman",hair:"#813f26",jacket:"#d61e37",sleeves:"#3b1928",boots:"#68233a"};
const dad:Outfit={...outfit,hat:"hair",hair:"#61382c",moustache:"#5b3029",jacket:"#3878bb",sleeves:"#36466b",buttons:"#ffd579",belt:"#703824",glasses:true,build:"stout"};
const sis:Outfit={...outfit,hat:"bun",hair:"#723324",jacket:"#8646ca",dress:"#7835ae",scarf:"#ffba39",ribbon:"#e7416b"};
const clerk:Outfit={...outfit,hat:"cap",cap:"#08744d",hair:"#392b22",jacket:"#fff1ca",apron:"#08714d",buttons:"#ffb94a"};
const pick=<T,>(f:number,keys:[number,T][])=>{let s=keys[0][1];for(const [t,v] of keys){if(t>f)break;s=v}return s};
const lines=[
 {id:"dad",from:16,to:18},{id:"milo",from:22,to:26},{id:"milo",from:84,to:90},{id:"sis",from:93,to:100},{id:"milo",from:100,to:101},
].map(item=>({...item,words:words.slice(item.from,item.to)}));
function dialogue(f:number,id:string){
 for(const l of lines)if(l.id===id){
  const v=dialogueAt(f,l.words);
  if(v.talk){
   const shape=pick<MouthK>(f,[[130,"dash"],[134,"teeth"],[137,"smileWide"],[140,"teeth"],[144,"O"],[148,"o"],[151,"dash"],
    [204,"O"],[208,"teeth"],[211,"smileWide"],[215,"teeth"],[219,"o"],[222,"O"],[227,"dash"],
    [704,"o"],[709,"teeth"],[712,"O"],[717,"teeth"],[720,"o"],[724,"dash"],[726,"O"],[729,"teeth"],[732,"o"],[736,"teeth"],[739,"smileWide"],
    [786,"dash"],[789,"O"],[793,"teeth"],[796,"o"],[800,"teeth"],[803,"o"],[806,"dash"],[809,"O"],[813,"teeth"],[818,"o"],[822,"teeth"],[826,"O"],[831,"smileWide"],
    [846,"teeth"],[848,"smileWide"],[852,"teeth"]]);
   return {talk:true,mouth:shape}
  }
 }
 return {}
}
export function actors(f:number){
 const cast:ActorFrame[]=[];
 const e=(a:number,b:number)=>easeIn(f,a,b);
 const env=(a:number,b:number,c:number,d:number)=>windowAt(f,a,b,c,d);
 const face=(...keys:[number,Expr][])=>pick(f,keys);
 const body=(id:string,o:Outfit,x:number,z:number,scale:number,expr:Expr,look:number,ly:number,headTilt:number,tilt:number,L:V3,R:V3,sq=0,more:Partial<ActorFrame>={})=>{
  const seed=id==="milo"?8:id==="dad"?12:id==="sis"?15:20;
  cast.push({id,world:"all",pos:[x,.008,z],outfit:o,seed,expr,look,lookY:ly,mode:"stand",view:"front",facing:0,scale,
   blink:[26,75,129,189,245,294,393,465,520,556,626,707,764,833,869,1040,1069,1140,1241,1333,1422,1553,1633,1677,1745,1806,1852].some(b=>f>=b+seed-8&&f<b+seed-5),
   hands:[L,R],headTilt:headTilt+2.64*sin(f*.153+seed),tilt:tilt+1.82*cos(f*.108+seed),
   squash:sq+.021*cos(f*.146+seed),...dialogue(f,id),...more});
 };
 const cash=dough(f),[cx,cy,cz]=cardPos(f);
 const bill=(side:number)=>V(cash[0]+side*(f<240?.143:.156),cash[1],cash[2]+.015);
 const grab=(s:number)=>V(cx+s*.146,cy,cz+.012);
 const set=scene(f);
 if(set==="inside"||set==="spill")return cast;
 let x=-.257;
 let l=V(x-.221,.802+.048*cos(f*.2)),r=V(x+.212,.832+.051*sin(f*.181));
 if(set==="kitchen"){
  const hunt=env(-10,0,42,68), refusal=env(161,174,193,204);
  const a=sin(f*.286), b=sin(.261*f+1.2),effort=env(856,872,881,894);
  const [dx,dy,dz]=drawer(f);
  l=lerpV3(l,V(-.454,.894+.253*(a+1),.394),hunt);
  r=lerpV3(r,V(.036,.888+.255*(b+1),.41),hunt);
  r=lerpV3(r,bill(-1),env(89,115,154,174));
  l=lerpV3(l,V(x-.37,1.242+.072*cos(f*.206)),env(173,198,230,240));
  r=lerpV3(r,V(x+.37,1.241+.079*sin(f*.277)),env(177,190,224,240));
  if(f>=365&&f<400)l=lerpV3(l,grab(-1),1-e(375,385));
  r=lerpV3(r,V(-.082,1.035,.465),env(451,462,470,486));
  r=lerpV3(r,V(.076,1.058,.493),env(662,678,717,740));
  l=lerpV3(l,V(-.587,1.092+.083*cos(f*.234)),env(704,720,742,768));
  const shake=env(823,846,855,867);
  r=lerpV3(r,V(.236,1.083+.056*pop(f,848),.245),shake);
  l=lerpV3(l,V(dx-.322,dy+.221,dz+.019),effort);r=lerpV3(r,V(dx+.271,dy+.216,dz+.019),effort);
  const raise=env(890,903,917,928);
  l=lerpV3(l,V(x-.34,1.32),raise);r=lerpV3(r,V(x+.34,1.32),raise);
  const ex=face([0,"strain"],[11,"shock"],[23,"determined"],[41,"nervous"],[51,"gasp"],[72,"curious"],[114,"amazed"],[130,"stern"],[162,"pained"],[173,"stern"],[203,"furious"],[230,"nervous"],
   [365,"smile"],[382,"proud"],[450,"curious"],[479,"smug"],[660,"sad"],[697,"regretful"],[731,"pained"],[755,"curious"],[798,"amazed"],[824,"greedy"],[844,"grin"],[861,"determined"],[872,"strain"],[893,"gasp"]);
  const look=f<48?.85*a:f<71?.23:f<236?.96:f<503?.53:f<730?.73:.94;
  const ly=f<64||f>364&&f<745||f>865?.958:f<123?.34:-.086;
  body("milo",milo,x,0,1,ex,look,ly,-6+9*sin(f*.132)+14*refusal*sin(f*.682),hunt*10*b+effort*12+6*pop(f,213),l,r,.093*hunt*a+effort*.144-.109*pop(f,900),{sweat:hunt,headTilt:-6+9*sin(f*.132)+14*refusal*sin(f*.682)});
  if(f<235){
    const hx=.779+1.17*(1-e(48,89));
    body("dad",dad,hx,-.028,1.037,face([0,"nervous"],[97,"sad"],[128,"pained"],[150,"despair"],[165,"shock"]),-.94,.094,5+5*cos(.147*f),-5,
     lerpV3(V(hx-.249,.92),bill(1),env(74,90,117,134)),V(hx+.199,1.086+.133*cos(.137*f)),.059*pop(f,133),{mode:f<90?"walk":"stand",phase:hx*.95})
  }
  if(f>=660){
   const sx=.769+1.099*(1-e(701,755))+.54*e(859,907);
   let h=lerpV3(V(sx-.224,.91),bill(-1),env(779,789,817,835));
   h=lerpV3(h,V(.239,1.081+.056*pop(f,848),.246),shake);
   body("sis",sis,sx,-.035,.974,face([660,"curious"],[766,"grin"],[779,"smug"],[808,"smile"],[833,"happy"],[858,"laugh"],[881,"shock"]),-.93,.272,6+6*sin(f*.127),-3-5*shake,h,V(sx+.212,1.075+.114*sin(f*.145)),.033*sin(f*.12),{mode:f<755||f>860?"walk":"stand",phase:sx});
  }
 }
 if(set==="home"){
   if(f<316){
     const t=env(252,281,315,325);
     r=lerpV3(r,grab(-1),t);l=lerpV3(l,V(-.596,1.328+.081*sin(f*.32)),t);
     body("milo",milo,x,0,1,face([240,"curious"],[261,"amazed"],[277,"gasp"],[291,"grin"]),.93,.635,-4+9*sin(f*.116),5,l,r,-.11*pop(f,280));
   }else{
     const [px,py,pz]=paper(f);
     const h=env(510,538,639,662);
     l=lerpV3(l,V(px-.341,py,pz),h);r=lerpV3(r,V(px+.341,py,pz),h);
     body("milo",milo,x,0,1,face([503,"neutral"],[523,"curious"],[555,"stern"],[570,"amazed"],[597,"shock"],[621,"gasp"],[643,"nervous"]),.733*sin(f*.205),1-.815*e(606,624),-6+4*sin(f*.125),-8*pop(f,612),l,r,-.131*pop(f,610))
   }
 }
 if(set==="cafe"){
   const later=f>1550, give=env(1782,1798,1816,1831),stop=env(1746,1769,1784,1799);
   let right=lerpV3(r,grab(-1),f<400?1:f<1096?1-e(1052,1065):1-e(1615,1634));
   right=lerpV3(right,bill(-1),give);
   l=lerpV3(l,V(-.562,1.212+.066*sin(f*.227)),env(1682,1701,1732,1752));
   l=lerpV3(l,V(-.476,1.489),env(1815,1836,1890,1910));
   body("milo",milo,x,0,1,face([316,"grin"],[343,"smile"],[1034,"determined"],[1064,"nervous"],[1551,"curious"],[1602,"smile"],[1621,"nervous"],[1671,"strain"],[1683,"gasp"],[1709,"grin"],[1746,"shock"],[1774,"pained"],[1818,"despair"],[1854,"sad"]),.83,f<1741?.833:.223,-3+6*sin(f*.106)+13*give,5-11*pop(f,1683)-12*e(1815,1847),l,right,.133*e(1812,1849)-.14*pop(f,1684));
   if(!later||f<1642){
     const hx=.736+1.09*e(1604,1642);
     body("clerk",clerk,hx,-.03,1.013,face([316,"smile"],[1034,"curious"],[1071,"smile"]),-.886,.86,5,-3,lerpV3(V(hx-.304,.861),grab(1),env(1046,1063,1092,1100)),V(hx+.259,1.04+.127*sin(f*.122)),0,{phase:hx,mode:f>=1605?"walk":"stand"});
   }else{
     const hx=.744+1.131*(1-e(1647,1733));
     let h=lerpV3(V(hx-.224,.829),sisterHand(f),stop);
     h=lerpV3(h,bill(1),env(1784,1812,1890,1900));
     body("sis",sis,hx,0,.974,face([1642,"curious"],[1700,"smug"],[1733,"smile"],[1751,"greedy"],[1786,"smug"],[1821,"grin"],[1854,"laugh"]),-.982,.328,7+4*cos(f*.155),-7*stop,h,V(hx+.235,1.036+.243*e(1819,1849)+.077*sin(f*.231)),.058*pop(f,1825),{mode:f<1733?"walk":"stand",phase:hx});
   }
   for(let i=0;i<2;i++){
    const xx=(i?-1:1)*(1.317+.42*sin(f*.043+i));
    body("extra"+i,{...outfit,hat:i?"hair":"bun",jacket:i?"#eeae53":"#4785b8",hair:"#3e2748"},xx,-1.18,.9,"smile",i?1:-1,.04,4,2,V(xx-.18,.785,-1.14),V(xx+.16,.823,-1.14),0,{phase:xx,mode:"walk"});
   }
 }
 return cast;
}
export const spec=(alt=false):PartSpec=>({id:"milo",totalFrames:TOTAL,initialWorld:"all",whips:[],camAt:f=>camera(f,alt),actorsAt:actors,dofAt:()=>({cInf:0}),grain:0,
 moodAt:f=>scene(f)==="vault"?{day:.31,golden:.23,twilight:.46}:scene(f)==="home"&&f<316?{day:.46,golden:.49,twilight:.05}:{day:.84,golden:.16,twilight:0},
 keyOverrideAt:f=>({keyPos:[-3.4,5.4,3.45],keyTarget:[0,1,0],keyColor:scene(f)==="home"?"#ffe1bd":"#ffedd1",
 keyIntensity:scene(f)==="vault"?1.58:1.853,envIntensity:.335,hemiIntensity:.754,shadowRadius:4.7,ambientLift:[.275,.287,.345]})});
