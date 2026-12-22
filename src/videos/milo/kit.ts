import * as T from "three";
import { makeCanvasTex, pbrBox, pbrStd, pbrBrass, pbrCyl } from "../../shorts_pbr";

export const gold=pbrBrass("#ffbb50",.39), burg=pbrStd("#9f233d"), wine=pbrStd("#5f1833"), dark=pbrStd("#362039"), teal=pbrStd("#0d555d"), milk=pbrStd("#ffe1ae");
export const bulb=new T.MeshStandardMaterial({color:"#fff3bd",emissive:"#ffd073",emissiveIntensity:1.5});
export const colors=["#cc3347","#0b858d","#d73734"];
export const group=(parent:T.Object3D,x=0,y=0,z=0)=>{
 const g=new T.Group(); g.position.set(x,y,z); parent.add(g); return g;
};
export const rand=(n:number)=>{const q=Math.sin(n*71.421+86.22)*15384.257;return q-Math.floor(q)};
export function block(g:T.Object3D,w:number,h:number,d:number,mat:T.Material,x:number,y:number,z:number,r=.012) {
 return pbrBox(g,w,h,d,mat,x,y,z,{radius:r,segments:1});
}
export type Draw = (c:CanvasRenderingContext2D,w:number,h:number)=>void;
export function paint(g:T.Object3D,w:number,h:number,x:number,y:number,z:number,draw:Draw,res=768) {
 const tex=makeCanvasTex(res,Math.round(res*h/w),draw);
 const material=new T.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.09,toneMapped:false});
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material);
 mesh.position.set(x,y,z); g.add(mesh);return mesh;
}
type Ctx=CanvasRenderingContext2D;
export function label(c:Ctx,text:string,x:number,y:number,size:number,max:number,color:string,font="Arial Black",stroke="") {
 c.font="900 "+size+"px "+font;
 c.fillStyle=color; c.textAlign="center";c.textBaseline="middle";c.lineJoin="round";
 if(stroke) {c.strokeStyle=stroke;c.lineWidth=size*.092;c.strokeText(text,x,y,max)}
 c.fillText(text,x,y,max);
}
export function star(c:Ctx,x:number,y:number,r:number,col:string,n=5){
 c.fillStyle=col;c.beginPath();
 for(let i=0;i<=2*n;i++){
  const a=i*Math.PI/n-Math.PI/2,rr=i%2?.43*r:r;
  c.lineTo(x+rr*Math.cos(a),y+rr*Math.sin(a));
 } c.fill();
}
export function card(c:Ctx,w:number,h:number,base:string,line:string) {
 c.fillStyle=base;c.beginPath();c.roundRect(0,0,w,h,h*.072);c.fill();
 c.strokeStyle=line;c.lineWidth=.014*h;c.beginPath();c.roundRect(.039*h,.039*h,w-.078*h,h*.922,h*.054);c.stroke();
}
export const textSign=(s:string,bg:string,fg:string,ff="Arial Black"):Draw=>(c,w,h)=>{
 card(c,w,h,bg,fg);label(c,s,w*.5,h*.516,h*.66,w*.88,fg,ff);
};
export function row(g:T.Object3D,n:number,y:number,z:number,width:number,r:number) {
 const bs=new T.InstancedMesh(new T.SphereGeometry(r,9,6),bulb,n);
 for(let j=0;j<n;j++)bs.setMatrixAt(j,new T.Matrix4().makeTranslation((j/(n-1)-.5)*width,y,z));
 bs.instanceMatrix.needsUpdate=true;g.add(bs);return bs;
}
export function ring(g:T.Object3D,r:number,tube:number,y:number,m:T.Material){
 const rim=new T.Mesh(new T.TorusGeometry(r,tube,8,48),m);
 rim.rotation.x=Math.PI/2;rim.position.y=y;rim.castShadow=true;g.add(rim);
}
export function banner(g:T.Object3D,x:number,y:number,z:number,w:number,h:number,draw:Draw) {
 const b=group(g,x,y,z);
 block(b,w+.07,h+.07,.083,dark,0,0,0,.03);
 block(b,w+.044,h+.044,.082,gold,0,0,.012,.024);
 paint(b,w,h,0,0,.055,draw,1024);return b;
}

export const ink=pbrStd("#382838"),wood=pbrStd("#af5b33"),oak=pbrStd("#ec9951"),bone=pbrStd("#fff1ce"),green=pbrStd("#077454"),lightgreen=pbrStd("#43b897"),pine=pbrStd("#154a43"),mint=pbrStd("#66c7bf"),red=pbrStd("#cd2f43"),navy=pbrStd("#354266"),blue=pbrStd("#266597"),pink=pbrStd("#f5747c"),orange=pbrStd("#ff9435"),chrome=pbrStd("#d5e5ee",{roughness:.27,metalness:.45}),yellow=pbrStd("#ffc93b"),brown=pbrStd("#593235");
export const flat=(s:string)=>new T.MeshBasicMaterial({color:s,toneMapped:false});
export function ball(g:T.Object3D,x:number,y:number,z:number,r:number,m:T.Material,sy=1,sx=1){
 const b=new T.Mesh(sphere,m);b.scale.set(sx*r,sy*r,r);b.position.set(x,y,z);b.castShadow=true;g.add(b);return b
}
const sphere=new T.SphereGeometry(1,14,9);
export const rod=(g:T.Object3D,x:number,y:number,z:number,rt:number,rb:number,h:number,m:T.Material)=>pbrCyl(g,rt,rb,h,m,x,y,z,{seg:24});
export function hoop(g:T.Object3D,x:number,y:number,z:number,r:number,t:number,m:T.Material){
 const rim=new T.Mesh(new T.TorusGeometry(r,t,8,44),m);rim.position.set(x,y,z);g.add(rim);return rim
}
export function bar(g:T.Object3D,a:number[],b:number[],r:number,m:T.Material){
 const start=new T.Vector3(...a),end=new T.Vector3(...b),d=end.clone().sub(start);
 const tube=rod(g,0,0,0,r,r,d.length(),m);tube.position.copy(start).lerp(end,.5);
 tube.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return tube;
}
export const tag=(g:T.Object3D,text:string,x:number,y:number,z:number,w:number,h:number,bg="#103c36",fg="#fff1c5")=>paint(g,w,h,x,y,z,textSign(text,bg,fg),640);
export function gift(g:T.Object3D,w=.34){
 const a=group(g),h=w*.613;
 block(a,w,h,w*.036,green,0,0,0,.008);
 paint(a,w,h,0,0,w*.021,(c,u,v)=>{
  card(c,u,v,"#006241","#a0ffb2");c.save();
  for(let i=0;i<4;i++){c.strokeStyle="#118253";c.lineWidth=9;c.beginPath();c.arc(u*.66,v*.89,u*(.27+.063*i),0,2*Math.PI);c.stroke()}
  c.fillStyle="#ffce58";c.beginPath();c.moveTo(u,0);c.lineTo(u*.77,0);c.lineTo(u,v*.37);c.fill();
  star(c,u*.5,v*.262,v*.175,"#ffe089");
  label(c,"STARBUCKS",u*.5,v*.571,v*.205,u*.852,"#ffffff");
  label(c,"G I F T   C A R D",u*.5,v*.804,v*.115,u*.66,"#ffdf8c","Arial");
  c.restore()
 },512);
 return a;
}
export function money(g:T.Object3D,value:number){
 const a=group(g),w=value===2?.325:.356,h=w*.563;
 block(a,w,h,.009,green,0,0,0,.003);
 paint(a,w,h,0,0,.006,(c,u,v)=>{
  card(c,u,v,value===2?"#ccf6a4":"#8de9ad","#134e3b");
  for(const x of [.097,.903])for(const y of [.17,.83]){c.fillStyle="#339668";c.beginPath();c.arc(u*x,v*y,v*.069,0,7);c.fill()}
  c.fillStyle="#08634e";c.beginPath();c.ellipse(u/2,v/2,u*.338,v*.396,0,0,7);c.fill();
  label(c,"$"+value,u*.5,v*.505,v*.544,u*.643,"#fff9c7")
 },512);return a
}
export function battery(g:T.Object3D){
 const a=group(g);
 rod(a,0,0,0,.033,.033,.161,ink);
 rod(a,0,.059,0,.034,.034,.05,orange);rod(a,0,.088,0,.017,.017,.014,chrome);
 rod(a,0,-.082,0,.03,.03,.008,chrome);
 paint(a,.052,.068,0,-.019,.034,(c,w,h)=>label(c,"AA",w*.5,h*.53,h*.483,w*.89,"white"),64);
 return a
}
export function fork(g:T.Object3D){
 const a=group(g);
 block(a,.035,.25,.019,chrome,0,-.051,0,.007);
 block(a,.076,.064,.017,chrome,0,.072,0,.01);
 for(let i=0;i<4;i++)block(a,.011,.103,.013,chrome,(i-1.5)*.021,.136,0,.004);
 return a;
}
export function mug(g:T.Object3D,x:number,y:number,z:number,m:T.Material=red){
 const a=group(g,x,y,z);
 rod(a,0,.085,0,.094,.068,.17,m);
 rod(a,0,.169,0,.081,.081,.009,brown);ring(a,.091,.006,.168,bone);
 hoop(a,.096,.091,0,.051,.014,m);
 return a;
}
export function plant(g:T.Object3D,x:number,y:number,z:number,s=1){
 const a=group(g,x,y,z);a.scale.setScalar(s);
 rod(a,0,.113,0,.163,.119,.226,red);rod(a,0,.191,0,.174,.174,.05,orange);
 rod(a,0,.226,0,.146,.146,.013,brown);
 for(let j=0;j<11;j++){
   const b=group(a);b.rotation.y=j*2.397;
   const q=ball(b,.076,.36+rand(j)*.16,0,.053,[green,lightgreen,pine][j%3],3.43,1.14);
   q.rotation.z=-.354-rand(j+32)*.675
 }
 return a;
}
export function lamp(g:T.Object3D,x:number,y:number,z:number,m:T.Material=green){
 rod(g,x,y+1,z,.013,.013,2,ink);
 rod(g,x,y+.113,z,.059,.059,.15,gold);
 rod(g,x,y,z,.083,.247,.224,m);
 ring(group(g,x,y,z),.246,.015,-.112,gold);
 ball(g,x,y-.099,z,.101,bulb,.8);
}
export function panel(g:T.Object3D,x:number,y:number,z:number,w:number,h:number,m:T.Material,inside:T.Material,vertical=false){
 block(g,w,h,.093,m,x,y,z,.023);block(g,w-.094,h-.099,.043,inside,x,y,z+.046,.014);
 block(g,w-.133,h-.146,.037,m,x,y,z+.066,.013);
 if(vertical)bar(g,[x+w*.286,y-.11,z+.119],[x+w*.286,y+.11,z+.119],.016,gold);
 else{block(g,w*.341,.033,.06,gold,x,y,z+.116,.014);for(const k of [-1,1])ball(g,x+k*w*.137,y,z+.094,.026,gold)}
}
export function vista(g:T.Object3D,x:number,y:number,z:number,w:number,h:number,nite=false){
 const v=group(g,x,y,z);
 const tex=makeCanvasTex(768,600,(c,W,H)=>{
  const gradient=c.createLinearGradient(0,0,0,H);gradient.addColorStop(0,nite?"#193576":"#70c7f7");gradient.addColorStop(1,nite?"#9f67b9":"#fff5bb");c.fillStyle=gradient;c.fillRect(0,0,W,H);
  for(let j=0;j<110;j++){
    c.fillStyle=nite?"#fff2ab":"#fff9e6ac";c.beginPath();
    c.arc(rand(j)*W,rand(209+j)*H*.76,nite?rand(j+18)*3:rand(j*5)*24,0,7);c.fill();
  }
  for(let j=0;j<10;j++){
    const t=H*(.48+.356*rand(j));
    c.fillStyle=nite?"#444374":"#65a2b5";c.fillRect(j*W/10,t,81,H);
    for(let k=0;k<3;k++)for(let l=0;l<8;l++){c.fillStyle=rand(k+l+j)>.53?"#ffdb7e":"#c4e6ee";c.fillRect(j*W/10+11+k*21,t+17+l*33,11,19)}
  }
 });
 const wall=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false}));v.add(wall);
 for(const k of [-1,0,1]){
   block(v,.046,h+.055,.136,bone,k*w/2,0,.08);
   block(v,w+.12,.054,.149,bone,0,k*h/2,.078);
 }
 block(v,w+.21,.066,.26,oak,0,-h/2,.093)
}
export function timbers(g:T.Object3D){
 const planks=makeCanvasTex(1024,1024,(c,w,h)=>{
  c.fillStyle="#82452a";c.fillRect(0,0,w,h);
  for(let i=0;i<20;i++){
   c.fillStyle=["#e7a766","#db9959","#d88f52","#eba866"][i%4];c.fillRect(0,i*51.2+1,1024,50.3);
   c.fillStyle="#7d422e";c.fillRect(rand(i+7)*1024,i*51.2,1.4,51);
   for(let j=0;j<40;j++){
    c.fillStyle=j%2?"#6d2d1526":"#ffe7b632";c.fillRect(rand(i*41+j)*1024,i*51.2+rand(j+19)*51,rand(3*j+8)*66,.8);
   }
  }
 });block(g,9,.105,8,pbrStd("#ffffff",{map:planks}),0,-.053,0,.001)
}
