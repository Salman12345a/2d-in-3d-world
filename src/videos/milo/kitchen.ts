import * as T from "three";
import {pbrStd,type WorldHandle} from "../../shorts_pbr";
import {group,rand,block,paint,label,star,card,ring,banner,ink,oak,wood,brown,blue,red,pink,navy,milk,orange,bone,chrome,yellow,gold,bulb,mint,green,teal,pine,lightgreen,flat,rod,ball,bar,hoop,tag,gift,money,battery,fork,mug,plant,lamp,panel,vista,timbers} from "./kit";
import {easeIn as e,windowAt as env,pop,actors,scene,dough,drawer,paper,cardPos,PI,sin,cos} from "./story";

function unit(g:T.Object3D,x:number){
 block(g,.926,.85,.66,teal,x,.424,-1.35);
 for(let n=0;n<3;n++)panel(g,x,.171+.268*n,-1.018,.909,.252,mint,teal);
 block(g,.931,.067,.762,bone,x,.891,-1.297)
}
function tiles(g:T.Object3D){
 const wall=pbrStd("#ffddaa"), tile=pbrStd("#ffd49d"),grout=pbrStd("#ffedcc");
 block(g,10,7,.134,wall,0,2,-1.985);
 block(g,8,1.415,.089,grout,0,1.332,-1.845);
 for(let j=0;j<5;j++)for(let i=-7;i<8;i++)block(g,.487,.236,.042,(i+j)%3?tile:wall,i*.5+(j%2)*.25,1+j*.251,-1.791,.008);
 for(let i=-3;i<=3;i++)unit(g,i*.926);
 for(let i=0;i<6;i++){
   const x=(i<3?-1:1)*(1.262+(i%3)*.68);
   block(g,.684,1.105,.43,teal,x,2.458,-1.609);
   panel(g,x,2.453,-1.377,.673,1.09,mint,teal,true)
 }
 vista(g,0,1.99,-1.73,1.773,1.874);
 block(g,1.994,.16,.191,oak,0,2.99,-1.552);
 for(let k=0;k<11;k++)ball(g,(k-5)*.168,2.887,-1.509,.102,k%2?bone:red,1.3);
 plant(g,-.651,1.078,-1.438,.642);
 for(let k=0;k<3;k++){
   const a=group(g,-1.175-k*.237,.927,-1.281),h=.246+k*.06;
   rod(a,0,h*.5,0,.101,.105,h,[red,milk,green][k]);rod(a,0,h,0,.109,.109,.05,oak);
   ball(a,0,h+.032,0,.036,gold);labelJar(a,k,h);
 }
 function labelJar(a:T.Group,k:number,h:number){tag(a,["TEA","SUGAR","FLOUR"][k],0,h*.525,.106,.142,.061,"#fff6d2","#642639")}
 const bowl=group(g,.686,.926,-1.203);
 rod(bowl,0,.069,0,.217,.114,.138,red);ring(bowl,.211,.009,.137,gold);
 for(let k=0;k<6;k++)ball(bowl,.123*cos(k*2.4),.147+.047*(k%3),.112*sin(k*2.4),.069,[red,orange,yellow][k%3]);
 rod(g,1.338,1.066,-1.255,.135,.109,.285,red);
 for(let i=0;i<5;i++){const a=group(g,1.339,1.161,-1.24+.009*i);a.rotation.z=(i-2)*.253;rod(a,0,.137,0,.015,.015,.348,brown);ball(a,0,.329,0,.052,oak,1.63)}
 bar(g,[-.278,1.325,-1.332],[.073,1.325,-1.332],.024,chrome);
 bar(g,[-.278,.916,-1.332],[-.278,1.327,-1.332],.03,chrome);rod(g,.073,1.276,-1.332,.026,.026,.113,chrome);
 lamp(g,-1.196,2.514,-.41,red);lamp(g,1.204,2.514,-.41,red);
}
function kitchenBox(g:T.Object3D){
 const box=group(g);
 block(box,.82,.072,.432,oak,0,-.113,-.206);
 for(const i of [-1,1])block(box,.044,.243,.4,wood,i*.387,-.009,-.206);
 block(box,.798,.246,.025,wood,0,0,-.417);
 panel(box,0,0,0,.86,.28,mint,teal);
 block(box,.206,.043,.044,gold,0,0,.16,.017);
 return box
}
export function kitchen(g:T.Group){
 timbers(g);tiles(g);
 // Teal island on the camera side. Drawer shadow is the actual pocket behind the pulled front.
 const cab=group(g,-.112,0,.267);
 block(cab,.861,.615,.31,teal,0,.302,-.008);
 block(cab,.814,.271,.012,ink,0,.692,.157);
 for(let i=0;i<2;i++)panel(cab,0,.149+i*.278,.184,.861,.264,mint,teal);
 block(cab,.956,.063,.488,wood,0,.904,.016);
 block(cab,.944,.031,.474,oak,0,.94,.015);
 const box=kitchenBox(g),m=money(g,2),bet=money(g,20),gc=gift(g);
 const jumpers=Array.from({length:12},(_,i)=>{
   const b=group(g);
   if(i%4===0){rod(b,0,0,0,.014,.014,.29,oak);ball(b,0,.153,0,.044,wood,1.57)}
   if(i%4===1){rod(b,0,0,0,.053,.055,.122,pink);rod(b,0,.06,0,.053,.053,.02,gold)}
   if(i%4===2){hoop(b,0,0,0,.055,.014,chrome);hoop(b,0,-.013,0,.027,.006,gold);block(b,.021,.094,.011,gold,0,-.116,0)}
   if(i%4===3){block(b,.137,.066,.032,yellow,0,0,0);block(b,.131,.022,.036,red,0,0,0)}
   return b;
 });
 const impact=Array.from({length:7},(_,i)=>{
    const a=group(g,.128,1.081,.282);
    a.rotation.z=i*PI*2/7;
    block(a,.011,.073,.012,flat("#ffd141"),0,.085,0);
    return a
 });
 return (f:number)=>{
  box.position.set(...drawer(f));box.rotation.z=.123*pop(f,7)+.246*env(f,878,897,901,907)+.11*pop(f,904);
  box.rotation.x=-.22*env(f,880,893,899,905);
  m.visible=f>=69&&f<184;m.position.set(...dough(f));m.rotation.z=.113*sin(f*.137);
  bet.visible=f>=783&&f<833;bet.position.set(...dough(f));bet.rotation.z=.14*sin(f*.171);bet.scale.setScalar(env(f,783,792,820,833));
  gc.visible=f>=365&&f<400;gc.position.set(...cardPos(f));gc.rotation.z=.051+.39*env(f,373,386,389,402);gc.rotation.x=-1.125*e(f,379,402);
  for(let i=0;i<jumpers.length;i++){
   const t=(f+8-3.6*i)/30, b=jumpers[i];b.visible=t>0&&t<.953;
   b.position.set(-.129+(i%2?-1:1)*(.204+t*(.993+.746*rand(i))),.748+(2.533+rand(i+1)*1.41)*t-4.9*t*t,.672+t*.212);
   b.rotation.set(t*5,.431*i+t*2,i+t*7)
  }
  impact.forEach(a=>{a.visible=f>=846&&f<859;a.position.x=.239;a.scale.setScalar(env(f,846,849,851,859)*1.39)})
 }
}
export function spill(g:T.Group){
 timbers(g);
 const q=kitchenBox(g);q.position.set(-.043,.145,.934);q.rotation.y=-.055;
 const junk=[fork(g),battery(g),battery(g),battery(g),gift(g,.38)];
 // Falling pieces bounce independently and come to rest around the same card.
 const dest=[[-.32,1.447,913,937,-.32],[.194,1.232,938,959,.71],[-.173,1.214,943,966,-.466],[.309,1.408,949,975,-1.03],[.057,1.522,982,1008,-.091]];
 for(let j=0;j<26;j++)ball(g,(rand(j)-.5)*1.115,.018,1.074+rand(j+4)*.792,.004+rand(j)*.007,j%3?brown:yellow);
 return (f:number)=>{
   junk.forEach((a,j)=>{
     const [x,z,first,last,angle]=dest[j],t=Math.max(0,Math.min(1,(f-first)/(last-first))),tail=Math.max(0,f-last);
     const bounce=(j===4?.037:.083)*Math.abs(sin(tail*.425))*Math.exp(-tail*.176);
     a.visible=f>=first;
     a.position.set(x*t+.043*sin(t*PI),.038+.32*(1-t)+(.245+.039*j)*4*t*(1-t)+bounce,1.057+(z-1.057)*t);
     a.rotation.order="YXZ";a.rotation.set(-PI*.5+(1-t)*(j===4?1.78:5.14)+bounce*2,angle+(1-t)*(j===4?-.57:2.572),0,"YXZ")
   })
 }
}
export function inside(g:T.Group){
 const c=gift(g,1.019);
 block(g,9,8,.12,brown,0,.18,-.867);
 for(const k of [-1,1]){
  block(g,2.345,1.056,.188,wood,k*1.276,.636,-.413);block(g,.074,1.138,1.29,oak,k*1.04,.694,.067);
  block(g,3,.097,.463,oak,0,.386,k*.551);
  block(g,3,.099,.092,gold,0,.347,k*.332);
  for(let j=0;j<4;j++)block(g,2,.013,.02,oak,k*.978,j*.233+.247,-.312);
 }
 block(g,2,.068,.632,oak,0,-.142,0);
 for(let i=0;i<3;i++){const q=battery(g);q.position.set(.643+i*.122,.553,.592);q.rotation.z=.428;q.scale.setScalar(2)}
 const k=fork(g);k.position.set(-.614,.599,.624);k.rotation.z=-.67;k.scale.setScalar(2.69);
 const motes=Array.from({length:62},(_,j)=>ball(g,rand(j)*2.064-1,.1,rand(j+2)*.945-.328,.004+rand(j+12)*.007,flat("#ffdd86")));
 return (f:number)=>{
  const t=e(f,406,444);
  c.position.set(.113*sin(f*.168),1.077-.969*t,.051+.023*sin(f*.16));c.rotation.set(-1.09*(1-t),.254*sin(f*.136),.276*cos(f*.199));
  motes.forEach((m,j)=>{m.position.y=rand(j+142)*1.319+.05*cos(j+f*.066)+rand(j)*.142*pop(f,437)})
 }
}
