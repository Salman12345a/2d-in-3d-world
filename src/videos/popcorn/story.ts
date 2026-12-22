import {
  track, smooth01, lerpV3, dialogueAt, SIDE_OUTFITS, type ActorFrame, type Outfit,
  type CamState, type V3, type PartSpec, type Expr, type MouthK,
} from "../../shorts_pbr";
import words from "../../../voice/popcorn/words_clean.json";

export const TOTAL = 1494;
export const top = .775;
export const slots = [-.47, 0, .47];
export const cupH = [.206, .30, .412], cupR = [.122, .15, .178];
export const dayEnd = (f:number) => smooth01((f-818)/62);
export const rise = (f:number, a:number, b:number) => smooth01((f-a)/(b-a));
export const envelope = (f:number, a:number, b:number, c:number, d:number) => rise(f,a,b)*(1-rise(f,c,d));
export const kick = (f:number, start:number, speed=.59) =>
  f < start ? 0 : Math.sin((f-start)*speed)*Math.exp(-(f-start)*.155);
export const flash = (f:number) => kick(f,1003)+kick(f,622)*.5+kick(f,1397)*.5;
const choose = <T,>(f:number, keys:[number,T][]) => {
  let value=keys[0][1];
  for (const [at,v] of keys) { if(f<at) break; value=v; }
  return value;
};
// Frame, aim X/Y, width at subject, lateral offset, elevation and roll in degrees.
// The lens travels along one continuous counter. Each move leads a word or a glance.
const cams:number[][] = [
 [0,-.053,1.206,.89,.095,.221,-3],[16,-.055,1.17,.94,-.07,.2,-1],
 [40,-.086,1.215,1.344,-.24,.32,2],[65,.06,1.18,1.917,-.29,.34,0],
 [94,.159,1.21,1.84,.18,.26,-2],[116,.09,1.15,1.44,.24,.32,0],
 [141,-.15,1.29,1.14,.05,.26,2],[160,-.12,1.33,1.23,-.12,.14,-2],
 [185,-.055,1.27,1.95,-.41,-.03,0],[210,.012,1.376,2.197,-.12,-.1,1],
 [226,.09,1.34,1.99,.21,.12,0],[252,0,1.22,1.71,.4,.28,0],
 [284,0,1.07,1.62,.095,.34,0],[304,-.02,.981,1.66,-.06,.36,0],
 [321,-.433,.98,1.091,-.21,.29,2],[342,-.448,.935,1.04,-.13,.245,0],
 [365,.412,.96,1.109,.18,.28,-2],[392,.468,.948,1.073,.075,.175,0],
 [419,-1.242,1.15,1.83,-.36,.49,2],[438,-1.32,1.15,1.51,-.115,.26,0],
 [461,-1.445,1.161,1.41,.125,.14,-2],[484,-1.457,1.144,1.35,.315,.28,0],
 [507,-1.421,1.133,1.16,.17,.4,2],[527,-1.32,.94,1.08,-.19,.705,1],
 [542,-1.29,.928,1.036,-.31,.77,0],[566,-.965,1.334,1.066,-.2,.17,-4],
 [585,-.72,1.34,1.07,-.095,.14,0],[604,-.281,1.206,1.36,.16,.38,2],
 [625,-.066,1.168,1.529,.28,.22,0],[649,.03,1.032,1.743,.14,.355,0],
 [665,.013,.93,1.021,.016,.212,0],[692,-.035,.941,1.003,-.115,.266,-2],
 [708,.035,.929,1.149,-.198,.326,0],[731,1.984,1.309,1.942,-.25,.265,0],
 [743,2.34,1.381,1.11,-.251,.19,3],[757,2.363,1.416,1.019,-.05,.108,-2],
 [773,2.308,1.34,1.202,.071,.04,0],[797,1.927,1.275,1.796,.19,.25,1],
 [819,1.686,1.29,2.299,.35,.47,0],[850,.17,1.295,2.427,.58,.22,-2],
 [872,.008,1.068,1.742,.17,.341,0],[894,.004,.934,1.067,-.062,.247,0],
 [914,.005,.92,.97,-.171,.19,2],[938,1.861,1.261,1.953,-.29,.29,0],
 [958,1.949,1.265,1.442,-.125,.166,1],[979,1.947,1.236,1.481,.06,.1,0],
 [993,1.958,1.252,1.397,.143,.137,-3],[1004,1.674,1.278,2.278,.076,.084,1],
 [1015,1.638,1.311,2.202,-.085,.11,0],[1035,1.538,1.298,2.14,-.245,.21,0],
 [1052,1.287,1.356,1.736,-.32,.21,-1],[1087,-1.288,1.227,1.985,-.244,.324,1],
 [1107,-1.394,1.195,1.71,.09,.2,0],[1123,-1.266,1.169,1.872,.28,.29,1],
 [1145,-1.293,1.194,1.57,.17,.19,-2],[1162,-1.414,1.173,1.457,.035,.103,0],
 [1180,.225,1.008,1.275,-.134,.12,1],[1201,.231,1.033,1.185,-.082,.142,0],
 [1224,.242,1.067,1.294,.12,.27,0],[1248,.393,1.11,1.098,.19,.32,-2],
 [1265,.447,1.115,1.023,.11,.235,0],[1286,.18,1.115,1.748,-.26,.425,2],
 [1310,.02,1.028,1.618,-.13,.24,0],[1340,0,.921,1.09,.058,.243,-2],
 [1360,-.006,.906,.97,.149,.191,0],[1383,.172,.974,1.437,.29,.204,1],
 [1405,.439,1.015,1.129,.125,.12,0],[1421,.418,1.132,1.158,-.096,.1,-2],
 [1448,0,1.32,2.216,-.32,.12,1],[1467,0,1.315,2.073,-.066,.083,0],
 [1494,0,1.298,1.916,.117,.08,0],
];
const channel=(i:number)=>track(...cams.map(k=>[k[0],k[i]] as [number,number]));
const [cx,cy,cw,off,elev,roll]=[1,2,3,4,5,6].map(channel);
export function camera(f:number):CamState {
 const x=cx(f)+.009*Math.sin(f*.062), y=cy(f)+.009*Math.cos(f*.092)+.022*flash(f);
 const fov=39, dist=cw(f)/(1.125*Math.tan(fov*Math.PI/360));
 return {pos:[x+off(f), y+elev(f), .33+Math.sqrt(dist*dist-off(f)**2-elev(f)**2)],
   look:[x,y,.33], fov, roll:(roll(f)+1.8*flash(f))*Math.PI/180};
}
export const presentM = (f:number)=> f<203 || f>=599;
export const liftM=track([0,.032],[16,.005],[45,.124],[86,.055],[110,0],[143,.227],[164,.18],[190,.15],[202,-.5],
 [598,-.55],[606,-.23],[615,.066],[624,.198],[637,.14],[647,0],[652,.012],[656,0]);
export const selectSize=(f:number,i:number)=> i===0 ? envelope(f,306,318,344,358) :
  i===1 ? envelope(f,649,663,699,718)+envelope(f,868,884,914,928)+envelope(f,1300,1326,1358,1380) :
  envelope(f,350,365,399,411)+envelope(f,1205,1221,1262,1279)+envelope(f,1377,1399,1494,1502);
export function sample(f:number,i:number):V3 {
 return [slots[i],top+.006+(i===1?liftM(f):0)+.011*Math.max(0,kick(f,[318,647,365][i])),.40];
}
export const tagFlip=(f:number) => f<203 ? 1 : rise(f,644,659);
export const erasing=track([936,0],[954,.11],[964,.61],[980,.84],[996,.986],[1002,1],[1008,.46],[1014,.54],[1022,.36],[1043,.0]);
export function eraser(f:number):V3 {
 const t=erasing(f);
 return [2.202-.321*t, .84+.449*t+.123*Math.sin(t*Math.PI), .332-.129*t];
}
export const notice=track([463,0],[478,.61],[487,1],[505,.94],[521,.62],[533,.36],[542,.3],[557,.02],[567,0]);
export const paper=(f:number):V3=>[-1.458+.041*notice(f),.637+notice(f)*.527,.37];
export const orders=[
 {a:390,end:432,i:0,buyer:0},{a:430,end:479,i:0,buyer:1},
 {a:1053,end:1108,i:2,buyer:2},{a:1107,end:1179,i:2,buyer:3},
];
export function trade(f:number, order:typeof orders[0]) {
 const {a,end,i}=order, t=(f-a)/(end-a);
 const give=rise(t,.19,.62), leave=rise(t,.63,.99), enter=rise(t,-.21,.33);
 const buyer=-2.87+1.169*enter-1.79*leave;
 const x=-.994-.33*give+(buyer+1.701)*give;
 const y=top+.003+Math.sin(give*Math.PI)*.072+.132*rise(t,.59,.81)+.023*Math.sin(leave*14);
 const pos:V3=[x,y,.311];
 return {buyer,pos,t, give,leave, reach:envelope(t,.18,.43,.96,1.1)};
}
const seller:Outfit={jacket:"#b52139", sleeves:"#ffe6b6",buttons:"#ffce53", belt:"#503044", beltBuckle:"#ffa52e",
 hat:"cap",cap:"#c6263b",hair:"#48273a", moustache:"#45243a",skin:"#fff5e3",build:"stout",cravat:"#ffca27",pants:"#393344",boots:"#52251b"};
const helper:Outfit={jacket:"#087f80",sleeves:"#22a697", buttons:"#ffdb84",hair:"#6e3726",glasses:true,
 hat:"hair",tie:"#ffc83a",skin:"#fff7ed",build:"adult",pants:"#293056",boots:"#463131"};
const leads = track([0,-.103],[32,-.101],[69,-.195],[103,-.185],[147,-.135],[198,0],[280,0],[313,-.13],[344,-.05],
 [377,.035],[391,-.11],[414,-.911],[463,-.936],[481,-1.098],[540,-1.097],[569,-.946],[580,-.819],[612,-.054],
 [634,-.052],[658,-.288],[704,-.321],[741,.908],[802,1.015],[844,.942],[915,.776],[960,.87],[991,.938],
 [1005,.865],[1046,.879],[1082,-.903],[1162,-.902],[1206,-.75],[1286,-.56],[1377,-.538],[1448,-.544],[1494,-.56]);
const helperX=track([690,2.48],[719,2.317],[741,2.32],[758,2.362],[786,2.317],[819,2.308],[885,2.45],
 [934,2.355],[972,2.293],[1000,2.287],[1009,2.473],[1036,2.332],[1080,2.279],[1250,1.51],[1294,.908],[1416,.914],[1444,.63],[1494,.588]);
const lookSeller=track([0,.3],[26,.4],[32,.98],[90,.97],[101,.022],[131,-.22],[152,.18],[177,.94],[198,-.38],
 [251,.12],[268,-.89],[313,-.98],[344,-.94],[351,.93],[392,.88],[405,-1],[461,-1],[498,-.733],[536,-.83],
 [549,.65],[578,.9],[591,0],[638,.15],[652,1],[741,.94],[814,.92],[849,-.96],[920,.28],[970,.88],[1028,1],
 [1037,-1],[1159,-1],[1175,.94],[1298,.87],[1345,.62],[1399,.94],[1451,.92],[1465,-.02]);
const ySeller=track([0,.95],[20,.87],[36,.08],[94,.01],[104,.96],[128,.9],[149,-.34],[196,-.86],[252,.47],
 [277,.86],[344,.72],[370,.81],[406,.1],[428,.7],[444,.25],[457,.85],[526,1],[541,.95],[549,-.8],[575,-.5],
 [594,1],[624,.52],[645,.94],[711,-.16],[771,.1],[818,.46],[888,.86],[946,.11],[992,.67],[1014,.1],[1055,.29],
 [1101,.08],[1140,.53],[1170,.14],[1241,.81],[1320,.83],[1399,.8],[1439,-.33],[1464,.02]);
const tip=track([0,4],[25,-3],[46,7],[84,4],[98,-5],[113,8],[144,-5],[159,6],[181,-4],[230,4],[286,-2],[342,-7],
 [368,6],[413,-7],[453,1],[491,-4],[517,-9],[542,5],[554,-7],[579,3],[618,-4],[648,6],[667,-3],[732,2],[749,-7],
 [775,6],[790,1],[845,-5],[940,2],[992,8],[1003,-10],[1009,6],[1026,-4],[1040,-8],[1119,-3],[1154,4],[1246,5],
 [1295,3],[1335,-6],[1388,6],[1410,-5],[1438,3],[1458,-6],[1475,3],[1494,0]);

const sellerFace:[number,Expr][]=[[0,"curious"],[17,"smile"],[40,"grin"],[59,"smile"],[72,"nervous"],[96,"sad"],[119,"pained"],[136,"curious"],[157,"amazed"],[178,"laugh"],[197,"proud"],[229,"smile"],[265,"curious"],[286,"grin"],[313,"smile"],[351,"proud"],[368,"smile"],[429,"grin"],[454,"curious"],[476,"shock"],[498,"sad"],[528,"nervous"],[547,"curious"],[562,"smug"],[583,"determined"],[607,"strain"],[625,"smile"],[643,"proud"],[689,"smug"],[746,"stern"],[775,"smug"],[814,"smile"],[858,"curious"],[952,"nervous"],[986,"shock"],[1003,"furious"],[1025,"stern"],[1038,"smug"],[1066,"smile"],[1090,"grin"],[1118,"smile"],[1147,"proud"],[1167,"grin"],[1190,"smug"],[1282,"curious"],[1305,"smile"],[1350,"smug"],[1394,"grin"],[1422,"smile"],[1442,"proud"],[1465,"grin"]];
const lineA=words.slice(70,74),lineS=words.slice(97,100);
function speech(f:number, line:typeof words, keys:[number,MouthK][]) {
 const s=dialogueAt(f,line);
 return s.talk ? {...s,mouth:choose(f,keys)} : {};
}
export function actors(f:number):ActorFrame[] {
 const a:ActorFrame[]=[], x=leads(f), hx=helperX(f), panicK=envelope(f,987,1003,1016,1035);
 const effort=envelope(f,597,611,614,626)+envelope(f,522,532,538,549);
 const offers=[...orders].find(o=> f>=o.a && f<o.end);
 const show=envelope(f,247,273,304,323);
 const carry=envelope(f,0,12,180,199)+envelope(f,584,608,647,667);
 const waving=envelope(f,1360,1394,1443,1493);
 let L:V3=[x-.252-.132*show,.844+.25*show+.034*Math.sin(f*.15),.159];
 let R:V3=[x+.246+.112*show,.87+.252*show+.024*Math.cos(f*.19),.159];
 const p=sample(f,1);
 if(carry>0) {
   L=lerpV3(L,[p[0]-.145,p[1]+.138,p[2]],carry);
   R=lerpV3(R,[p[0]+.145,p[1]+.138,p[2]],carry);
 }
 if(offers) {
   const {pos,t}=trade(f,offers);
   const take=envelope(t,-.1,.09,.53,.678);
   L=lerpV3(L,[pos[0]+cupR[offers.i]*.933,pos[1]+cupH[offers.i]*.47,pos[2]],take);
   R=lerpV3(R,[x+.091,1.015+.21*Math.sin(t*5),.11],.7);
 }
 if (notice(f)>0) {
   const [px,py]=paper(f);
   L=lerpV3(L,[px+.164,py+.015,.376],rise(notice(f),0,.26));
   R=lerpV3(R,[x+.127,1.218,.152],notice(f));
 }
 const idea=envelope(f,541,558,577,592);
 R=lerpV3(R,[x+.332,1.49+.035*Math.sin(f*.32),.095],idea);
 R=lerpV3(R,[1.275,1.342+.055*kick(f,1003),.223],panicK);
 L=lerpV3(L,[x-.311,1.061,.154],panicK);
 L=lerpV3(L,[x-.322,1.304+.072*Math.sin(f*.23),.12],waving);
 R=lerpV3(R,[x+.351,1.24+.06*Math.cos(f*.173),.115],waving);
 const active=Math.abs(leads(f+1)-x)>.016;
 a.push({world:"lobby",id:"seller",outfit:seller,pos:[x,.029,0],mode:active?"walk":"stand",phase:x*.79,
   view:"front",facing:0,seed:7,scale:1.027,hands:[L,R],blink:[26,102,205,264,342,469,540,590,648,765,840,908,1031,1120,1325,1391,1441].some(i=>f>=i&&f<i+3),
   tilt:1.82*Math.sin(f*.109)+effort*5+panicK*6-7*flash(f),headTilt:tip(f),
   look:lookSeller(f),lookY:ySeller(f),squash:effort*.177+.065*flash(f)-.16*panicK+.021*Math.cos(f*.12),
   expr:choose(f,sellerFace),...speech(f,lineS,[[1003,"O"],[1006,"o"],[1009,"teeth"],[1011,"O"],[1014,"teeth"],[1016,"O"],[1021,"dash"]])});
 const laugh=envelope(f,735,742,756,766);
 const point=envelope(f,753,773,794,812);
 const reach=envelope(f,930,952,1045,1060);
 const [ex,ey,ez]=eraser(f);
 const win=envelope(f,1375,1407,1478,1494);
 const gl=trackHelper(f);
 const catchK=envelope(f,1000,1009,1016,1036);
 a.push({world:"lobby",id:"assistant",outfit:helper,pos:[hx,.097+.087*rise(f,1415,1444),.008],mode:"stand",view:"front",facing:0,seed:15,scale:.966,
  hands:[lerpV3([hx-.224-.184*point,.87+point*.42+win*.36+Math.sin(f*.36)*.032,.125],[ex+.072,ey,ez+.025],reach),
    [hx+.205+.135*catchK,.88+.26*laugh+.39*catchK+.27*point+.46*win+.053*Math.sin(f*.198),.113]],
  look:gl,lookY:.53+.298*Math.cos(f*.065)-.52*catchK-.65*point,blink:[729,808,898,958,1014,1136,1314,1446].some(k=>f>=k&&f<k+3),
  tilt:-3.2-5*point+laugh*(10*Math.sin(f*.595))+catchK*13-3*win+2.5*Math.sin(f*.136),
  headTilt:3*Math.sin(f*.234)+12*point-6*catchK+laugh*7,squash:.108*laugh*Math.sin(f*.643)+.09*kick(f,1008),
  expr:choose<Expr>(f,[[0,"curious"],[732,"grin"],[740,"laugh"],[760,"grin"],[770,"curious"],[794,"smug"],[842,"nervous"],[930,"determined"],[998,"curious"],[1005,"shock"],[1020,"nervous"],[1038,"curious"],[1294,"amazed"],[1310,"curious"],[1362,"smile"],[1403,"amazed"],[1422,"laugh"],[1442,"smile"],[1461,"grin"]]),
  ...speech(f,lineA,[[772,"O"],[775,"o"],[779,"o"],[782,"dash"],[784,"O"],[787,"teeth"],[789,"O"],[793,"o"],[796,"dash"]])});
 if(f<176){
  const xg=.596+1.514*(1-rise(f,42,68))+1.89*rise(f,101,153), no=envelope(f,53,69,95,110);
  a.push({world:"lobby",id:"refuse",outfit:{...SIDE_OUTFITS.ordinaryWoman,jacket:"#804585",dress:"#68387e",apron:undefined,hair:"#7b3c2a"},pos:[xg,.114,-.035],scale:.943,view:"front",
    mode:f>106||f<66?"walk":"stand",phase:xg,expr:f<65?"curious":f<87?"stern":"nervous",look:-1,lookY:.8,headTilt:4+no*10*Math.sin(f*.467),
    tilt:3+no*8,squash:.061*kick(f,65),hands:[[xg-.22-.13*no,.899+.405*no+.051*Math.sin(f*.279),.116],[xg+.21,.893+.16*no,.103]]});
 }
 for(const o of orders) {
   const {buyer,pos,t,reach}=trade(f,o);
   if(t<-.2||t>=1) continue;
   const costumes:Outfit[]=[SIDE_OUTFITS.ordinaryMan,SIDE_OUTFITS.intelligentWoman,SIDE_OUTFITS.guard,
    {...SIDE_OUTFITS.ordinaryWoman,apron:undefined,jacket:"#753872",dress:"#843577",scarf:"#ffc342"}];
   const r:V3=lerpV3([buyer+.235,.947,.148],[pos[0]-cupR[o.i]*.933,pos[1]+cupH[o.i]*.49,pos[2]],reach);
   a.push({world:"lobby",id:"customer"+o.buyer,outfit:costumes[o.buyer],scale:.97,pos:[buyer,.078,-.012],
    mode:t>.645||t<.29?"walk":"stand",phase:buyer*.92,view:"front",look:.88,lookY:.45+.435*reach,seed:o.buyer+31,
    tilt:4+5.5*Math.sin(t*6),headTilt:-6+8*Math.sin(t*8),squash:.105*kick(t*50,30),expr:t<.34?"curious":t<.63?"smile":o.i===2?"amazed":"grin",
    hands:[[buyer-.183,.897+.185*rise(t,.5,.78),.124],r]});
 }
 return a;
}
const trackHelper=track([0,-.8],[741,-.93],[785,-.96],[834,-.56],[939,-.92],[991,-.89],[1009,-1],[1071,-.98],[1302,-.35],[1398,-.91],[1448,-.9],[1462,.15]);
export const spec:PartSpec={id:"popcorn",totalFrames:TOTAL,initialWorld:"lobby",whips:[],camAt:camera,actorsAt:actors,grain:0,
 dofAt:()=>({cInf:0}),moodAt:f=>({day:.8*(1-dayEnd(f)),golden:.2,twilight:.8*dayEnd(f)}),
 keyOverrideAt:f=>({keyPos:[-3.5,5.85,3.58],keyTarget:[0,.97,0],keyColor:"#ffe6c3",
 keyIntensity:2.22-dayEnd(f)*.38,envIntensity:.365-.091*dayEnd(f),hemiIntensity:.84-.17*dayEnd(f),shadowRadius:5,
 ambientLift:[.303,.32,.393]})};
