import * as T from "three";
import { pbrStd,pbrCyl,texPlankFloor, type WorldHandle, type V3, smooth01 } from "../../shorts_pbr";
import { banner,blackboard,block,bucket,bulb,burg,card,coin,dark,gold,group,kernels,label,milk,paint,rand,row,showSign,star,tags,teal,textSign,wine } from "./props";
import { actors,dayEnd,envelope,eraser,flash,kick,notice,orders,paper,presentM,rise,sample,selectSize,slots,tagFlip,top,trade } from "./story";

function theater(g:T.Group){
 const wood=pbrStd("#ffffff",{map:texPlankFloor("#975337","#61332f",27,[6,3])});
 const shade=pbrStd("#224256"), ivory=pbrStd("#f2c788");
 // Sweeping cinema lobby. Brass pilasters and draped velvet frame the street windows.
 block(g,16,.12,12,wood,0,-.06,0);
 block(g,14,7,.19,shade,0,2.9,-4.28);
 const sky=new T.MeshBasicMaterial({color:"#ffe9aa",toneMapped:false});
 block(g,10,4,.08,sky,0,2.36,-4.05);
 const windows=group(g,0,0,-3.946);
 const skyline=paint(windows,10,3.34,0,1.71,0,(c,w,h)=>{
   for(let i=0;i<33;i++) {
     const x=i*w/31,bw=w*(.025+.043*rand(i)),bh=h*(.23+.436*rand(i+43));
     c.fillStyle=i%2?"#413f68":"#544768";c.fillRect(x,h-bh,bw,bh);
     c.fillRect(x+bw*.31,h-bh-15,bw*.32,18);
     for(let j=0;j<3;j++)for(let k=0;k<8;k++){
       c.fillStyle=rand(k*33+i*17+j)>.42?"#ffcf73":"#7b6790";
       c.fillRect(x+bw*(.15+j*.26),h-bh+15+23*k,bw*.107,12);
     }
   }
 },1536);
 block(g,11,1.2,.14,teal,0,.52,-2.09);
 block(g,11,.075,.18,gold,0,1.106,-2.07);
 block(g,11,1.6,.2,wine,0,3.896,-2.05);
 for(let k=-4;k<=4;k++){
   const x=k*1.31;
   block(g,.072,2.02,.11,dark,x,2.1,-2.116);
   block(g,.027,2,.118,gold,x,2.1,-2.123);
   block(g,1.3,.052,.12,dark,x+.655,2.47,-2.115);
 }
 for(const x of [-3.27,-1.05,1.05,3.27]){
   block(g,.325,4.1,.41,wine,x,1.8,-1.76);
   for(let k=-2;k<=2;k++)pbrCyl(g,.063,.087,4.48,k%2?burg:wine,x+.101*k,2.24,-1.55,{seg:9});
   block(g,.564,.12,.32,gold,x,1.28,-1.51);
   block(g,.59,.075,.36,gold,x,2.78,-1.51);
 }
 // Back wall and fluted counter set the price cards off against the warm maple.
 block(g,7.5,.73,.386,wine,0,.355,.45);
 block(g,7.5,.062,.603,wood,0,top-.031,.409);
 for(const y of [.095,.171,.495,.74])block(g,7.502,.022,.025,gold,0,y,.716);
 for(let k=-6;k<=6;k++){
   const x=k*.55;
   block(g,.032,.514,.057,gold,x,.394,.668);
   block(g,.472,.23,.032,burg,x+.275,.333,.656);
   const diamond=block(g,.092,.092,.019,gold,x+.275,.333,.689);diamond.rotation.z=.7854;
 }
 banner(g,0,.326,.694,1.066,.231,(c,w,h)=>showSign(c,w,h,"CINEMA"));
 const crest=group(g,0,2.797,-.69);
 for(let j=-8;j<=8;j++){
   const t=j*.154;
   const fin=block(crest,.025,.806-.104*(j%2),.022,gold,Math.sin(t)*.58,Math.cos(t)*.58,.015);
   fin.rotation.z=-t;
 }
 block(crest,7.5,.077,.19,gold,0,.014,-.049);
 block(crest,7.5,.366,.095,wine,0,-.183,-.036);
 row(crest,41,.082,.061,6.7,.022);
 const canopy=group(g,0,2.239,-.23);
 block(canopy,7.6,.455,.75,burg,0,0,-.41);
 for(let i=-11;i<=11;i++){
   const x=i*.329;
   block(canopy,.336,.156,.27,i%2?milk:burg,x,-.156,-.021,.044);
 }
 for(const y of [.22,.16,-.224]) block(canopy,7.67,.032,.102,gold,0,y,.107);
 const marquee=banner(canopy,0,.003,.107,1.848,.399,(c,w,h)=>showSign(c,w,h,"POPCORN"));
 const title=banner(canopy,0,.003,.105,1.904,.402,(c,w,h)=>showSign(c,w,h,"DECOY EFFECT"));
 for(const y of [.271,-.27]) row(canopy,33,y,.125,4.5,.032);
 for(const x of [-2.902,2.964]){
   block(g,.17,2.08,.26,teal,x,1.041,.31);
   block(g,.112,2.02,.13,gold,x,1.042,.45);
   for(let j=0;j<7;j++)pbrCyl(g,.047,.047,.054,bulb,x,.90+j*.169,.547,{rx:Math.PI/2});
 }
 // Art deco machine with a warm kernel bin, kettle, vents and a striped canopy.
 const machine=group(g,-1.89,.42,-1.02);
 block(machine,.967,.438,.682,burg,0,.224,0);
 block(machine,.99,.043,.713,gold,0,.445,0);
 block(machine,.921,.857,.045,ivory,0,.905,-.32);
 block(machine,.92,.326,.6,ivory,0,.626,0);
 for(const x of [-.433,.433]) for(const z of [-.318,.318]) block(machine,.052,.927,.044,gold,x,.877,z);
 kernels(machine,.32,.731,218,96);
 pbrCyl(machine,.25,.148,.16,dark,0,1.173,0);
 pbrCyl(machine,.079,.079,.147,gold,0,1.25,0);
 block(machine,1.036,.236,.77,burg,0,1.422,0);
 paint(machine,1.006,.204,0,1.422,.39,textSign("HOT • FRESH","#a62033","#fff3b2","Georgia"));
 row(machine,10,1.58,.373,.953,.027);
 for(const x of [-2.49,2.41]){
   const b=banner(g,x,1.86,-1.385,.585,1.02,(c,w,h)=>{
     card(c,w,h,"#153f54","#dca555");
     for(let i=0;i<16;i++) {
       c.beginPath();c.moveTo(w/2,h*.433);c.arc(w/2,h*.433,w*.397,i*.393,i*.393+.147);
       c.fillStyle="#305f78";c.fill();
     }
     star(c,w/2,h*.431,w*.276,"#ffb843");
     label(c,"TONIGHT",w/2,h*.8,h*.091,w*.806,"#ffdec7","Georgia");
   }); b.rotation.y=x<0?.095:-.12;
 }
 return (f:number)=>{
   const night=dayEnd(f);
   sky.color.set("#ffdc9d").lerp(new T.Color("#374686"),night);
   skyline.material.color.setRGB(.76+.24*night,.75+.25*night,.83+.17*night);
   marquee.visible=f<1434;title.visible=f>=1434;
   canopy.position.y=2.239-.065*rise(f,1421,1441);
   const angle=rise(f,1421,1448)*Math.PI;
   marquee.rotation.x=angle;title.rotation.x=angle-Math.PI;
   bulb.emissiveIntensity=.93+.11*Math.sin(.22*f)+night*.58+.51*envelope(f,1420,1450,1480,1494);
 };
}

function register(g:T.Group) {
 const till=group(g,-2.303,top,.393);
 block(till,.54,.124,.46,dark,0,.063,0);
 block(till,.516,.26,.365,teal,0,.222,0,.041);
 block(till,.494,.044,.418,gold,0,.16,0);
 block(till,.486,.137,.178,dark,0,.395,-.042);
 paint(till,.43,.106,0,.397,.049,textSign("CASH","#112f30","#fff392","Georgia"),384);
 for(let i=-2;i<=2;i++)for(let j=0;j<2;j++)pbrCyl(till,.023,.023,.055,milk,i*.076,.267-j*.057,.199,{rx:1.571});
 const note=group(g);
 block(note,.334,.389,.012,milk,0,0,0);
 paint(note,.327,.38,0,0,.007,(c,w,h)=>{
   card(c,w,h,"#fff2d2","#c07b51");
   for(let j=0;j<7;j++){
      c.fillStyle="#b8997a";c.fillRect(.134*w,(.65+.036*j)*h,w*(.728-(j%3)*.1),.006*h);
   }
   label(c,"RENT",w*.5,h*.241,h*.231,w*.842,"#442033","Georgia");
   c.save();c.translate(w/2,h*.479);c.rotate(-.107);
   c.lineWidth=9;c.strokeStyle="#cd2134";c.strokeRect(-w*.34,-h*.12,w*.68,h*.24);
   label(c,"DUE",0,0,h*.216,w*.605,"#cd2134");c.restore();
 });
 const cash=[-.112,0,.093].map((x,i)=>{
   const m=coin(g,.052);m.position.set(-1.348+x,top+.008,.538+Math.cos(i*3)*.047);
   m.rotation.x=-Math.PI/2;return m;
 });
 return (f:number)=>{
   note.visible=f>469&&f<558;note.position.set(...paper(f));note.rotation.z=-.24+.14*notice(f)+.041*Math.cos(f*.303);
   note.rotation.x=-.16-.78*(1-notice(f));
   cash.forEach((q,j)=>{
     const v=envelope(f,480,495,552,564);
     q.visible=v>.005;q.scale.setScalar(v);
     q.rotation.x=-Math.PI/2+.74*envelope(f,505+j*5,511+j*5,517+j*5,526+j*5);
     q.position.y=top+.012+.05*Math.abs(Math.cos(q.rotation.x));
   });
 };
}

export function lobby():WorldHandle{
 const root=new T.Group();
 const updateRoom=theater(root),updateRegister=register(root);
 const board=blackboard(root);
 const wipe=group(root);
 block(wipe,.172,.08,.069,dark,0,0,0);
 block(wipe,.19,.046,.075,milk,0,-.029,.015);
 block(wipe,.178,.042,.041,burg,0,.02,.045);
 // Forearm in front of the board. Its wrist shares the actor target while
 // its visible sleeve spans the change of depth at the frame of the menu.
 const forearm=group(root);
 const skin=pbrStd("#16868d");
 const sleeve=pbrCyl(forearm,.012,.013,1,skin,0,0,0);
 const cuff=pbrCyl(forearm,.016,.016,.047,milk,0,0,0);
 const up=new T.Vector3(0,1,0);
 const buckets=slots.map((_,i)=>bucket(root,i)), tiles=slots.map((_,i)=>tags(root,i));
 const tray=slots.map((x,i)=>{
   const p=group(root,x,top+.003,.4);
   pbrCyl(p,[.14,.169,.198][i],[.139,.162,.19][i],.01,teal,0,0,0,{seg:48});return p;
 });
 const zero=banner(root,0,.638,.727,.392,.176,textSign("0 SOLD","#9c1934","#fff5d2"));
 const arrow=group(root,.245,1.469,.413);
 paint(arrow,.926,.28,0,0,0,(c,w,h)=>{
   c.lineWidth=25;c.lineCap="round";c.strokeStyle="#40223c";c.beginPath();
   c.moveTo(.042*w,.766*h);c.quadraticCurveTo(.315*w,h*.012,w*.919,h*.391);c.stroke();
   c.strokeStyle="#ffe76d";c.lineWidth=13;c.stroke();
   c.beginPath();c.moveTo(.854*w,.202*h);c.lineTo(.944*w,.414*h);c.lineTo(.837*w,.593*h);
   c.lineJoin="round";c.lineWidth=25;c.strokeStyle="#40223c";c.stroke();
   c.strokeStyle="#ffe76d";c.lineWidth=13;c.stroke();
 },768);
 const half=coin(arrow,.149);half.position.set(-.056,.034,.047);
 
 const sales=orders.map(o=>bucket(root,o.i));
 const money=orders.map(()=>coin(root,.047));
 const jackpot=Array.from({length:15},()=>coin(root,.058));
 const frontHands=Array.from({length:6},()=>{
   const dot=new T.Mesh(new T.SphereGeometry(.027,14,9),new T.MeshBasicMaterial({color:"#301322"}));
   root.add(dot);return dot;
 });
 const flakes=Array.from({length:20},(_,j)=>{
    const q=group(root);kernels(q,.008,0,1,81+j);return q;
 });
 return {id:"lobby",root,update(f){
    updateRoom(f);updateRegister(f);
    // The same price tile rises again after the unsold tally folds away.
    const none=envelope(f,862,881,911,928)+envelope(f,1322,1337,1363,1377);
    zero.visible=none>.01;zero.scale.y=Math.max(.001,none);zero.rotation.z=.055*none;
    board.medium.visible=f>=648;
    wipe.position.set(...eraser(f));wipe.rotation.z=1.07*envelope(f,943,973,1004,1031)+.12*kick(f,1003);
    forearm.visible=f>=956&&f<=1026;
    if(forearm.visible) {
      const [x,y,z]=eraser(f);
      const grip=new T.Vector3(x+.072,y,z+.033);
      const joint=new T.Vector3(2.159, y-.063,.192);
      const dir=grip.clone().sub(joint);
      sleeve.position.copy(joint).lerp(grip,.5);sleeve.scale.y=dir.length();
      sleeve.quaternion.setFromUnitVectors(up,dir.normalize());
      cuff.quaternion.copy(sleeve.quaternion);cuff.position.copy(grip).addScaledVector(dir,-.049);
    }
    for(let i=0;i<3;i++) {
      const k=selectSize(f,i);
      const b=buckets[i];b.visible=i!==1||presentM(f);b.position.set(...sample(f,i));
      b.rotation.z=.055*kick(f,[319,647,364][i])+(i===1?.106*envelope(f,15,43,85,122)*Math.sin(f*.107):0);
      b.rotation.y=.032*Math.cos(f*.158+i);
      b.scale.setScalar(1+(i===2?.102:.042)*k);
      tray[i].visible=i!==1||presentM(f);
      const {t,face,accent}=tiles[i]; t.position.set(slots[i],.632,.724);accent.visible=k>.63;
      t.visible=i!==1||tagFlip(f)>.01;
      t.rotation.x=i===1?(1-tagFlip(f))*Math.PI*.5:0;
      face.scale.y=i===1?Math.max(.001,1-none):1;
      t.scale.setScalar(1+k*.043);
    }
    const show=envelope(f,1171,1185,1238,1254);
    arrow.visible=show>.008;arrow.scale.setScalar(show*(1+.019*Math.sin(f*.27)));

    half.rotation.y=Math.PI*2*rise(f,1173,1191)+.117*Math.sin(.147*f);
    for(let j=0;j<orders.length;j++){
      const o=orders[j],q=sales[j],m=money[j];
      const {pos,t,leave}=trade(f,o);
      q.visible=t>=0&&t<1;m.visible=t>.175&&t<.522;
      q.position.set(...pos);q.position.y-=.61*(1-rise(t,.002,.175));
      q.rotation.z=-.062*Math.sin(6*t)+.047*Math.sin(16*leave);
      const u=rise(t,.175,.517);
      m.position.set(-1.58+.565*u,.921+.419*Math.sin(u*Math.PI),.445);
      m.rotation.y=u*Math.PI*3;
      m.scale.setScalar(envelope(t,.175,.23,.446,.518));
    }
    for(let j=0;j<jackpot.length;j++){
      const s=j%2?-1:1,q=jackpot[j], start=j*3.31;
      const t=(f-(f<500?146:1372)-start)/30;
      q.visible=t>0&&t<1.02;
      if(!q.visible)continue;
      q.position.set(s*(.508+t*(.68+rand(j)*.82)),.88+(3.7+1.1*rand(2*j))*t-4.91*t*t,.55+rand(j*.3)*.37);
      q.rotation.y=9*t+j;q.rotation.z=t*4;
    }
    // The visible hand tip shares the very same target as the projected wrist.
    const cast=actors(f);let index=0;
    for(const dot of frontHands)dot.visible=false;
    for(const a of cast){
      if(!a.hands||a.id==="refuse")continue;
      for(const pt of a.hands) {
        const dot=frontHands[index++]; if(!dot)break;
        dot.position.set(...pt);dot.position.z+=.015;
        dot.visible=pt[2]>.16&&pt[1]>.79;
      }
    }
    for(let j=0;j<flakes.length;j++){
      const q=flakes[j];
      const start=f<240?2:f<800?619:f<1300?1003:1394;
      const t=(f-start-(j%7)*1.44)/30;
      q.visible=t>=0&&t<.79&&start!==1003;
      if(q.visible){
        const x0=start===1003?1.467:start===1394?.47:0;
        q.position.set(x0+(j%2?1:-1)*(.074+t*(.57+rand(j)*1.18)),(start===1003?1.15:1.02)+(1.53+1.32*rand(5*j))*t-4.9*t*t,.505+.28*rand(9*j));
        q.rotation.x=8*t;q.rotation.z=9*t+j;
        q.scale.setScalar(1.1*(1-rise(t,.482,.777)));
      }
    }
 }};
}
