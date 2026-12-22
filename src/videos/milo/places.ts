import * as T from "three";
import {pbrStd,type WorldHandle} from "../../shorts_pbr";
import {group,rand,block,paint,label,star,card,ring,banner,ink,oak,wood,brown,blue,red,pink,navy,milk,orange,bone,chrome,yellow,gold,bulb,mint,green,teal,pine,lightgreen,flat,rod,ball,bar,hoop,tag,gift,money,battery,fork,mug,plant,lamp,panel,vista,timbers} from "./kit";
import {easeIn as e,windowAt as env,pop,actors,scene,dough,drawer,paper,cardPos,PI,sin,cos} from "./story";

function present(g:T.Object3D,x:number,y:number,z:number,s:number,m:T.Material){
 const a=group(g,x,y,z);a.scale.setScalar(s);
 block(a,.347,.29,.34,m,0,.149,0,.013);block(a,.361,.079,.36,m,0,.269,0,.014);
 block(a,.056,.312,.364,gold,0,.157,0,.005);block(a,.361,.314,.055,gold,0,.157,0,.004);
 for(const t of [-1,1]){const b=hoop(a,t*.044,.354,0,.05,.012,yellow);b.scale.y=.6;b.rotation.z=t*.472}
 return a
}
export function home(g:T.Group){
 timbers(g);
 const wall=pbrStd("#476383");
 block(g,10,5,.09,wall,0,2,-2.098);
 block(g,9,1,.123,blue,0,.45,-2.023);
 for(let k=-14;k<=14;k++)block(g,.026,2.853,.056,navy,.222*k,2.253,-2.01);
 block(g,9,.086,.211,oak,0,1.003,-2.006);block(g,9,.15,.217,oak,0,.083,-2.007);
 const christmas=group(g),spring=group(g);
 vista(christmas,-.56,1.978,-1.934,1.739,1.683,true);vista(spring,-.56,1.978,-1.934,1.739,1.683);
 // Gold piping, stacked cushions and chair legs on the reading sofa.
 const couch=group(g,-.343,0,-.827);
 block(couch,2.87,.412,.76,red,0,.351,0,.111);block(couch,2.972,.834,.222,red,0,.76,-.358,.1);
 for(let i=-1;i<=1;i++){
   block(couch,.886,.139,.686,pink,.898*i,.583,0,.061);
   block(couch,.895,.511,.221,pink,.897*i,.902,-.244,.106);
   for(const j of [-1,1])ball(couch,.896*i+.173*j,.939,-.122,.039,red);
 }
 for(const i of [-1,1]){
  block(couch,.283,.596,.818,red,i*1.371,.51,0,.12);
  block(couch,.455,.418,.186,i===1?yellow:mint,i*1.063,.828,.014,.09).rotation.z=-i*.236;
  rod(couch,i*1.18,.126,.243,.063,.04,.249,brown)
 }
 for(const i of [-1,1])for(let j=0;j<4;j++)rod(g,-.55+i*(1.024+.094*j),1.891,-1.651,.113,.144,2.37,j%2===0?burgundy: red);
 function tree(){
  const a=group(christmas,1.049,0,-.451);
  rod(a,0,.415,0,.12,.14,.8,brown);
  for(let i=0;i<5;i++){
   const y=.731+i*.381,r=.759-i*.101;
   rod(a,0,y,0,i===4?.011:.073,r,.953,i%2?green:pine);
   for(let j=0;j<16;j++){
    const th=j*PI/8+i*.214,rr=r*(.905+.05*cos(th*3))+.022;
    ball(a,rr*sin(th),y-.379+.059*cos(th*3),rr*cos(th),j%2?.036:.056,j%2?bulb:[red,gold,mint][(j+i)%3])
   }
  }
  paint(a,.467,.483,0,2.81,.008,(c,w,h)=>star(c,w*.5,h*.5,h*.48,"#ffdc62"),256);
  for(let k=0;k<6;k++)present(a,(k-3)*.303,.01,.355+.187*(k%2),1+rand(k)*.52,[red,blue,mint][k%3])
 }
 tree();
 const lampgroup=group(spring,1.142,0,-.422);
 rod(lampgroup,0,.046,0,.281,.29,.087,navy);rod(lampgroup,0,1.014,0,.028,.028,1.99,gold);
 rod(lampgroup,0,2.012,0,.26,.381,.452,yellow);ball(lampgroup,0,1.84,0,.127,bulb);
 plant(spring,.839,0,.055,1.368);
 const cal=group(spring,.586,1.47,.034);
 block(cal,.529,.594,.082,navy,0,0,0,.026);
 tag(cal,"MARCH",0,.193,.044,.481,.164,"#b32141","white");
 tag(cal,"21",0,-.08,.044,.481,.362,"#fff6d7","#3d1836");
 for(let i=-1;i<=1;i++)ball(cal,i*.142,.296,.001,.024,gold);
 const dust=Array.from({length:45},(_,j)=>ball(christmas,rand(j+6)*3.4-1.68,0,-1.586+rand(j)*.624,.01+rand(j)*.013,flat("#fff4ce")));
 const box=present(christmas,.161,.676,.315,1,red);
 const gc=gift(christmas);
 const desk=group(g);block(desk,3.27,.094,.614,oak,0,.639,.545,.044);block(desk,2.897,.614,.479,wood,0,.302,.477);
 for(let i=0;i<10;i++)block(desk,.021,.58,.031,brown,(i-5)*.302,.297,.724);
 mug(desk,-.684,.692,.48,blue);
 const page=group(spring);
 block(page,.731,.486,.019,milk,0,0,0,.008);
 paint(page,.719,.472,0,0,.012,(c,w,h)=>{
    card(c,w,h,"#fff4d5","#632c30");
    label(c,"THE DAILY",w*.5,h*.139,h*.18,w*.82,"#432735","Georgia");
    c.fillStyle="#241d3c";c.fillRect(w*.055,h*.26,.891*w,6);
    label(c,"STARBUCKS",w*.5,h*.394,h*.156,w*.93,"#006344");
    label(c,"MILLIONS",w*.5,h*.591,h*.199,w*.862,"#b82e39");
    label(c,"IN UNUSED BALANCES",w*.5,h*.772,h*.097,w*.906,"#482636");
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)c.fillRect(w*(.063+.298*i),h*(.864+j*.028),w*.263,4)
 },768);
 const top=group(christmas);block(top,.416,.062,.348,red,0,0,0,.021);block(top,.052,.064,.356,gold,0,0,0,.008);
 const stars=Array.from({length:12},(_,i)=>ball(christmas,0,0,.448,.022,bulb));
 return (f:number)=>{
  christmas.visible=f<316;spring.visible=!christmas.visible;
  gc.position.set(...cardPos(f));gc.scale.setScalar(e(f,254,282));gc.rotation.z=.045+.297*pop(f,277);
  top.position.set(.161+.499*e(f,254,277),.998+.277*sin(e(f,254,277)*PI)-.319*e(f,254,277),.315);
  top.rotation.z=-1.41*e(f,255,277);box.rotation.z=.06*pop(f,256);
  dust.forEach((m,j)=>{m.position.y=3.1-((rand(j+144)*3.1+f*.011)%3.1)});
  stars.forEach((m,j)=>{const t=(f-267-j%3)/30;m.visible=t>0&&t<.87;m.position.set(.16+(j%2?1:-1)*(.091+t*(.4+.43*rand(j))),1+(1.32+1.19*rand(4*j))*t-3.15*t*t,.296);m.scale.setScalar(.021*(1-e(t,.4,.85)))});
  cal.rotation.z=.14*sin(.092*f);cal.position.y=1.457+e(f,526,552)*2.22;
  page.position.set(...paper(f));page.rotation.z=-.072*cos(.147*f)
 }
}
const burgundy=pbrStd("#831f3e");

function cup(g:T.Object3D,x:number,y:number,z:number,s=1){
 const a=group(g,x,y,z);a.scale.setScalar(s);
 rod(a,0,.147,0,.111,.079,.286,bone);
 rod(a,0,.278,0,.119,.121,.032,pine);rod(a,0,.304,0,.111,.111,.024,pine);
 rod(a,0,.144,0,.104,.097,.123,oak);
 paint(a,.118,.119,0,.15,.111,(c,w,h)=>{c.fillStyle="#006241";c.beginPath();c.arc(w/2,h/2,w*.48,0,7);c.fill();star(c,w/2,h/2,w*.34,"#fffed1")},128);return a
}
function bakery(g:T.Object3D,x:number,z:number){
 const a=group(g,x,1.087,z);
 for(let i=0;i<3;i++){
   const b=group(a,0,i*.253);
   block(b,1.286,.044,.528,oak,0,0,0,.012);
   for(let j=-2;j<=2;j++){
    const t=group(b,.223*j,.089,.073);
    rod(t,0,0,0,.088,.067,.117,i%2?brown:wood);ball(t,0,.046,0,.094,i%2?oak:yellow,.76);
    ball(t,0,.095,.029,.032,i%2?red:brown)
   }
 }
 for(const s of [-1,1])rod(a,s*.615,.365,.099,.023,.023,.769,gold);
 block(a,1.341,.067,.603,pine,0,.742,0)
}
export function cafe(g:T.Group){
 timbers(g);
 block(g,12,7,.25,pine,0,2,-3.45);
 const slat=pbrStd("#2d876f");
 for(let i=-16;i<=16;i++)block(g,.21,4.68,.085,i%2?green:slat,i*.232,2.183,-3.252,.002);
 for(let i=-1;i<2;i+=2){
   vista(g,2.574*i,1.947,-3.053,1.68,2.752);
   lamp(g,i*1.121,2.449,-1.255,orange);
   plant(g,i*1.946,.956,-1.769,.93)
 }
 const sign=banner(g,0,2.678,-2.21,2.606,.502,(c,w,h)=>{
  card(c,w,h,"#005638","#fbda80");label(c,"STARBUCKS",w*.5,h*.526,h*.582,w*.799,"#ffffdd");
  for(const k of [.05,.95])star(c,w*k,h*.51,h*.091,"#ffca42")
 });
 for(const i of [-1,1])bar(g,[i*.922,2.889,-2.21],[i*.922,4.89,-2.21],.017,ink);
 for(let i=-1;i<=1;i++)banner(g,.9*i,1.838,-3.061,.819,1.135,(c,w,h)=>{
  card(c,w,h,"#16333a","#e1ac6d");label(c,["ESPRESSO","COFFEE","BAKERY"][i+1],w*.5,h*.142,h*.117,w*.88,"#ffe0a4","Georgia");
  const menus=[["Latte","Mocha","Cappuccino","Macchiato"],["House Blend","Cold Brew","Americano","Reserve"],["Cookies","Muffins","Brownies","Scones"]];
  menus[i+1].forEach((t,j)=>{label(c,t,.399*w,(.31+j*.151)*h,h*.057,w*.59,"#ffffff","Georgia");label(c,(3+(j%3))+".50",.797*w,(.31+j*.151)*h,h*.052,.181*w,"#ffcb70")})
 },);
 block(g,7,1,.813,wood,0,.501,-2.272);block(g,7,.088,1,oak,0,1.04,-2.196);
 bakery(g,1.326,-2.023);
 const machine=group(g,-.737,1.087,-2.097);
 block(machine,1.168,.673,.37,chrome,0,.339,0,.056);block(machine,1.026,.364,.27,ink,0,.233,.079);
 block(machine,1.119,.134,.09,navy,0,.578,.179);
 for(const j of [-1,0,1]){
   const q=j*.35;
   ball(machine,q,.581,.234,.039,j===0?red:bulb);
   rod(machine,q,.42,.249,.058,.041,.129,chrome);mug(machine,q,.091,.247,j===0?pink:milk).scale.setScalar(.81);
   cup(machine,q,.674,0,.628)
 }
 const table=group(g);
 block(table,6,.701,.577,pine,0,.358,.552);
 for(let j=-21;j<=21;j++)block(table,.109,.659,.064,j%2?green:slat,j*.127,.37,.849);
 block(table,6.04,.094,.754,wood,0,.713,.533,.026);
 block(table,6.035,.048,.751,oak,0,.768,.531);
 block(table,6.021,.027,.053,gold,0,.627,.868);
 block(table,6.021,.047,.05,gold,0,.09,.855);
 const kiosk=group(g,.119,.796,.509);
 block(kiosk,.353,.043,.233,ink,0,.02,0,.016);
 block(kiosk,.141,.169,.071,chrome,0,.108,0);
 block(kiosk,.528,.326,.091,ink,0,.23,0,.031);
 const displays=["$1.50","SCAN","•••","$1.50"].map((t,i)=>{
   const a=group(kiosk,0,.23,.05);
   paint(a,.477,.269,0,0,0,(c,w,h)=>{
     card(c,w,h,i===1||i===2?"#163845":"#074637",i===3?"#e5ff88":"#80d7b3");
     label(c,i===1?"READY":i===2?"CHECKING":"BALANCE",w*.5,h*.258,h*.183,w*.877,"#fff8d2");
     label(c,t,w*.5,h*.65,h*.482,w*.889,i===1||i===2?"#9dfcf5":"#d4ff72");
   },512);return a;
 });
 const gc=gift(g),cupA=cup(g,-.587,.792,.434),slip=money(g,20);
 cup(g,.932,.792,.473,.942);cup(g,1.163,.792,.511,.764);plant(g,-1.017,.793,.653,.516);
 const valid=group(g);tag(valid,"NO EXPIRY",0,0,0,.537,.125,"#105440","#ffed96");
 const ray=block(g,.379,.01,.009,flat("#ff4147"),0,0,0,.001);
 const spark=Array.from({length:12},(_,j)=>{const a=group(g,.119,1.032,.555);a.rotation.z=j*PI/6;block(a,.013,.094,.011,flat("#ffd242"),0,.388,.061);return a});
 const shadow=flat("#351829");
 const palm=group(g);
 ball(palm,0,0,0,.044,shadow,.632,1.314);
 for(let j=0;j<3;j++)ball(palm,-.047-j*.01,.008+.012*j,0,.013,shadow,.994,2.13);
 return (f:number)=>{
  const late=f>=1551;
  const t=e(f,1621,1646);
  const pay=e(f,1731,1768);
  kiosk.position.y=.796-.456*env(f,1541,1550,1610,1640)-.525*pay-.364*env(f,1021,1034,1047,1069);
  displays.forEach((a,i)=>a.visible=i===(f<365?0:f<1078?1:f<1682?2:3));
  gc.visible=f<1628;gc.position.set(...cardPos(f));gc.rotation.z=.105*cos(f*.184);gc.scale.setScalar(f<365?.88:late?1.178:1);
  if(f<=365)gc.position.z=.652;
  if(f>=1034&&f<1096){gc.rotation.x=-.239*e(f,1062,1079)}
  if(late)gc.position.y+=.022;
  valid.visible=late&&f<1624;valid.position.set(-.046,1.298+.046*sin(f*.11),.464);valid.scale.setScalar(env(f,1580,1590,1614,1624));
  ray.visible=f>1072&&f<1086;ray.position.set(.224,1.035-.157*e(f,1072,1086),.676);
  cupA.position.x=-.587-.432*e(f,338,362);
  slip.visible=f>=1784;slip.position.set(...dough(f));slip.rotation.z=.121*sin(.151*f)+.15*e(f,1833,1858);
  slip.scale.setScalar(e(f,1783,1795));
  const sp=env(f,1681,1686,1692,1705);
  spark.forEach(a=>{a.visible=sp>0;a.scale.setScalar(.84+.282*e(f,1681,1706));a.children[0].scale.y=sp});
  palm.visible=f>=1747&&f<1791;palm.position.set(.299+.034*sin(f*.134),1.105+.022*cos(f*.138),.309);palm.scale.setScalar(env(f,1747,1768,1780,1791))
 }
}
