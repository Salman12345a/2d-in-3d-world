import * as T from "three";
import {pbrStd,type WorldHandle} from "../../shorts_pbr";
import {group,rand,block,paint,label,star,card,ring,banner,ink,oak,wood,brown,blue,red,pink,navy,milk,orange,bone,chrome,yellow,gold,bulb,mint,green,teal,pine,lightgreen,flat,rod,ball,bar,hoop,tag,gift,money,battery,fork,mug,plant,lamp,panel,vista,timbers} from "./kit";
import {easeIn as e,windowAt as env,pop,actors,scene,dough,drawer,paper,cardPos,PI,sin,cos} from "./story";

function coin(g:T.Object3D,r:number){
 const a=group(g);
 rod(a,0,0,0,r,r,.197*r,gold).rotation.x=PI/2;
 hoop(a,0,0,.097*r,.874*r,.051*r,yellow);
 paint(a,1.556*r,1.556*r,0,0,.134*r,(c,w,h)=>label(c,"$",w*.5,h*.5,h*.884,w*.933,"#a34b14"),128);
 return a;
}
function message(g:T.Object3D,w:number,h:number,head:string,main:string,tail:string,bg="#073936"){
 const plate=group(g);
 block(plate,w+.052,h+.051,.103,gold,0,0,-.041,.032);
 block(plate,w+.018,h+.018,.106,pine,0,0,-.021,.018);
 paint(plate,w,h,0,0,.039,(c,W,H)=>{
  card(c,W,H,bg,"#ffcb56");
  label(c,head,W*.5,H*.177,H*.134,W*.927,"#edffed","Arial");
  label(c,main,W*.5,H*.478,H*.424,W*.923,"#ffda62","Arial Black","#47251e");
  label(c,tail,W*.5,H*.819,H*.142,W*.91,"#ffffff");
 },1024);return plate
}
export function vault(g:T.Group){
 block(g,12,9,.12,navy,0,2,-2.833);
 block(g,10,.12,8,pine,0,-.068,0);
 for(let i=-10;i<=10;i++){
  const x=i*.314;
  block(g,.223,4.7,.238,i%2?pine:teal,x,2.1,-2.547);
  block(g,.021,4.62,.29,gold,x,2.1,-2.53)
 }
 // A rotating brass vault dial and concentric grooves frame the demonstration.
 const dial=group(g,0,1.485,-1.191);
 for(let i=0;i<6;i++){
   const r=1.969-i*.147;
   const m=[ink,gold,pine,teal,green,navy][i];
   rod(dial,0,0,.058*i,r,r,.097,m).rotation.x=PI*.5;
   hoop(dial,0,0,.058*i+.051,r-.043,.013,gold)
 }
 for(let k=0;k<48;k++){
   const b=group(dial);b.rotation.z=2*PI*k/48;
   block(b,k%4?.022:.039,k%4?.088:.161,.033,k%4?gold:bulb,0,1.681,.222);
   if(k%3===0)ball(b,0,1.331,.285,.036,gold);
 }
 for(let k=0;k<5;k++){const b=group(dial);b.rotation.z=k*PI/2.5;block(b,.09,1.07,.093,teal,0,.538,.387)}
 for(let k=0;k<3;k++)rod(g,0,.079+k*.096,0,1.467-.111*k,1.465-.111*k,.106,[pine,gold,green][k]);
 const cards=Array.from({length:19},(_,j)=>gift(g,j===0?.695:.371));
 const coins=Array.from({length:28},(_,j)=>coin(g,.055+.057*rand(j)));
 const guess=[message(g,.835,.583,"GUESS  01","$1","MILLION"),message(g,.835,.583,"GUESS  02","$10","MILLION")];
 const huge=message(g,1.826,1.069,"STARBUCKS    /    FY 2025","$222","MILLION IN REVENUE","#063632");
 const question=paint(g,.74,.708,0,2.086,.28,(c,w,h)=>label(c,"?",.5*w,.5*h,h*.855,w*.987,"#ffda60","Arial Black","#4a2315"),512);
 // A plot of previous spending leads into an estimate, then one ledger line fills gradually.
 const chart=group(g,0,1.3,.001);
 block(chart,1.644,1.336,.084,pine,0,0,-.115,.036);
 block(chart,1.587,1.274,.053,teal,0,0,-.057,.021);
 for(let i=0;i<5;i++)block(chart,1.421,.009,.018,lightgreen,0,-.504+.174*i,-.012,.003);
 const axis=tag(chart,"PAST SPENDING",0,.427,.013,1.346,.281,"#052d38","#fff0bc");
 const forecast=tag(chart,"ESTIMATE",0,.427,.019,1.346,.281,"#052d38","#ffdc70");
 const graph=Array.from({length:8},(_,i)=>block(chart,.127,1,.112,i<5?mint:yellow,-.593+i*.168,0,.06,.012));
 const ledger=group(g,0,1.355,.168);
 block(ledger,1.617,1.136,.095,brown,0,0,-.064,.046);
 block(ledger,1.546,1.08,.057,milk,0,0,-.022,.019);
 tag(ledger,"REVENUE",0,.346,.026,1.342,.244);
 const bars=Array.from({length:4},(_,i)=>{
   const a=group(ledger,-.464,.124-i*.163,.035);
   ball(a,-.139,0,0,.051,gold);
   block(a,1.018,.068,.012,oak,.502,0,-.004);
   const h=block(a,1,.073,.02,green,.5,0,.011);
   return h
 });
 const stamp=message(g,1.746,.782,"UNUSED BALANCES","BREAKAGE","RECOGNIZED OVER TIME","#8a233c");
 const disks=Array.from({length:26},(_,j)=>{
   const x=(j%2?1:-1)*(.777+.142*Math.floor(j/8));return rod(g,x,.335+Math.floor((j%8)/2)*.085,-.431+Math.floor(j/8)*.38,.154,.154,.069,gold)
 });
 return (f:number)=>{
  dial.rotation.z=.003*(f-1096)+.687*e(f,1240,1272)+.462*e(f,1430,1494);
  const spread=e(f,1106,1167);
  cards.forEach((a,j)=>{
    const t=env(f,1096+j*.91,1117+j*.91,1173+j*.7,1196+j*.7);
    a.visible=j===0?f<1195:t>0;
    if(j===0){a.position.set(0,1.192+.092*sin(f*.12)+2.54*e(f,1162,1197),.443);a.rotation.set(.052*cos(.103*f),.352*sin(.122*f),-.1*sin(f*.11));return}
    const angle=j*PI/9+.012*f;
    a.position.set(cos(angle)*(.46+.523*spread),1.338+sin(angle)*(.28+.631*spread)+.064*(1-t),.093+.242*sin(2*angle));
    a.rotation.set(.143*sin(.166*f+j),.404*cos(f*.065+j),angle+PI*.5);a.scale.setScalar(t)
  });
  guess.forEach((a,j)=>{
   const t=env(f,1187+j*21,1206+j*21,1241,1250);
   a.visible=t>0;a.position.set((j===0?-.454:.454)*t,1.291+.039*sin(.108*f+2*j)-1.73*e(f,1241,1251),.258);a.scale.setScalar(t+.104*pop(f,1207+j*21));a.rotation.z=(j?1:-1)*.052
  });
  question.visible=f>1177&&f<1249;question.scale.setScalar(env(f,1177,1191,1240,1249));question.rotation.z=.111*sin(.187*f);
  const big=env(f,1245,1252,1318,1336);
  huge.visible=big>0;huge.scale.setScalar(big+.096*pop(f,1252));huge.position.set(0,1.61+.038*cos(f*.103)+e(f,1319,1336)*1.913,.309);huge.rotation.y=.072*sin(.089*f);
  coins.forEach((a,j)=>{
    const t=(f-1248-j*1.57)/30;
    const z=j%2?1:-1;
    if(f<1334){
     a.visible=t>=0&&t<1.328;
     a.position.set(z*(.34+.79*t+rand(j)*.318),.342+(4.512+rand(j+15)*2.981)*t-4.91*t*t,.075+rand(j)*.142);
     a.rotation.set(t*2,j+t*8,t*1.25);
    }else{
      const h=(f-1420-2.9*j)/28;
      a.visible=h>0&&h<1;
      a.position.set(.596-1.106*h,2.23+1.007*h-2.095*h*h,-.04);a.rotation.set(0,8*h+j,0)
    }
  });
  chart.visible=f>=1323&&f<1464;chart.position.y=1.355-2.617*(1-env(f,1323,1343,1447,1464));
  axis.visible=f<1397;forecast.visible=!axis.visible;
  graph.forEach((b,j)=>{
    const v=e(f,j<5?1331+j*6:1394+(j-5)*7,j<5?1346+j*6:1415+(j-5)*7)*[.206,.374,.287,.506,.623,.553,.581,.611][j];
    b.visible=v>.001;b.scale.y=v;b.position.y=-.504+v*.5;b.scale.x=j<5?1:.912+.088*sin(f*.287)
  });
  ledger.visible=f>1449&&f<1537;ledger.position.y=1.351+2.54*(1-env(f,1449,1468,1517,1537));
  bars.forEach((b,i)=>{b.scale.x=e(f,1460+11*i,1476+11*i);b.position.x=b.scale.x*.502;b.visible=b.scale.x>.001});
  stamp.visible=f>=1517;stamp.position.set(0,1.491,.307);stamp.scale.setScalar(e(f,1518,1529)+.124*pop(f,1529));stamp.rotation.z=-.069+.136*pop(f,1528);
  disks.forEach((a,i)=>a.position.y=.335+Math.floor((i%8)/2)*.085+.096*pop(f,1251+i%8))
 }
}
