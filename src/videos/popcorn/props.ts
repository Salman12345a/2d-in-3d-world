import * as T from "three";
import { makeCanvasTex, pbrBox, pbrStd, pbrBrass, pbrCyl } from "../../shorts_pbr";
import { cupR,cupH } from "./story";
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
const cornGeo=new T.SphereGeometry(1,8,6);
const cornMat=pbrStd("#ffffff",{roughness:.86});
// Four lobes per popped kernel, warm undersides and occasional toasted creases.
export function kernels(g:T.Object3D,radius:number,y:number,n:number,seed:number) {
 const k=new T.InstancedMesh(cornGeo,cornMat,n*4);
 const p=new T.Object3D();
 for(let i=0;i<n;i++){
   const d=radius*Math.sqrt((i+.35)/n),a=i*2.39996;
   const r=.017+rand(i+seed)*.011, level=y+Math.sqrt(Math.max(0,radius*radius-d*d))*.41+rand(i+seed+77)*.023;
   for(let l=0;l<4;l++){
    const angle=l*Math.PI*2/3+a,core=l===3;
    p.position.set(d*Math.cos(a)+(core?0:r*.69*Math.cos(angle)),level+(core?-.009:rand(i+l*7)*.012),d*Math.sin(a)+(core?0:r*.69*Math.sin(angle)));
    p.rotation.set(a,l,i);p.scale.set(r*.79,r*.87,r*.63);p.updateMatrix();
    k.setMatrixAt(4*i+l,p.matrix);
    k.setColorAt(4*i+l,new T.Color(core?"#dc8123":rand(i+l*11+seed)>.72?"#ffcf65":"#fff0b0").multiplyScalar(.76+rand(i+seed+l)*.27));
   }
 }
 k.castShadow=true;k.receiveShadow=true;g.add(k);
}
function tubMat(i:number) {
 return pbrStd("#ffffff",{map:makeCanvasTex(1024,448,(c,w,h)=>{
  c.fillStyle="#fff1c5";c.fillRect(0,0,w,h);
  for(let j=0;j<14;j++){
    c.fillStyle=colors[i];c.fillRect((j-.25)*w/14,0,w/28,h);
    c.fillStyle="#59223633";c.fillRect((j+.25)*w/14,0,5,h);
  }
  for(const yy of [0,h-27]){
    c.fillStyle=colors[i];c.fillRect(0,yy,w,27);
    c.fillStyle="#ffcf60";c.fillRect(0,yy+9,w,7);
  }
 }),roughness:.52});
}
const tubs:T.Material[]=[];
export function bucket(g:T.Object3D,i:number) {
 const b=group(g),r=cupR[i],h=cupH[i];
 const mat=tubs[i]??(tubs[i]=tubMat(i));
 pbrCyl(b,r,r*.735,h,mat,0,h/2,0,{seg:48});
 ring(b,r,.009,h,milk);ring(b,r*.737,.005,.005,milk);
 const face=paint(b,r*1.43,r*1.25,0,h*.53,r*.914,(c,w,h)=>{
   c.translate(w/2,h/2);
   for (const [scale,color] of [[.99,"#70253a"],[.944,"#ffc44f"],[.84,"#8a2832"],[.80,i===1?"#115663":"#b31c2d"]] as const) {
     c.beginPath(); c.ellipse(0,0,w*scale*.5,h*scale*.5,0,0,Math.PI*2);c.fillStyle=color;c.fill();
   }
   c.rotate(-.10);
   label(c,"POP!",0,10,h*.35,w*.815,"#fff7cf","Arial Black","#622136");
   for(const s of [-1,1])star(c,s*w*.14,-h*.222,h*.048,"#ffe187");
   star(c,0,-h*.26,h*.072,"#ffe187");
   label(c,"★ ★ ★",0,h*.246,h*.1,w*.43,"#ffe397","Arial");
 },384);
 face.rotation.x=r*.265/h;
 kernels(b,r*.96,h-.008,[49,73,100][i],11*i);
 return b;
}
export function coin(g:T.Object3D,r=.055){
 const c=group(g);
 pbrCyl(c,r,r,r*.2,gold,0,0,0,{seg:40,rx:Math.PI/2});
 for(const sign of [-1,1]){
  const a=paint(c,2*r,2*r,0,0,r*.107,(ctx,w,h)=>{
    const grad=ctx.createLinearGradient(0,0,w,h);
    grad.addColorStop(0,"#ffec95");grad.addColorStop(.5,"#f9be42");grad.addColorStop(1,"#e78d28");
    ctx.fillStyle=grad;ctx.beginPath();ctx.arc(w/2,h/2,.49*w,0,7);ctx.fill();
    ctx.strokeStyle="#bf6817";ctx.lineWidth=w*.025;ctx.beginPath();ctx.arc(w/2,h/2,w*.423,0,7);ctx.stroke();
    label(ctx,r>.1?"50¢":"$",w/2,h*.52,h*.53,w*.76,"#974321","Arial Black");
  },256);
  if(sign===-1){a.position.z=-r*.107;a.rotation.y=Math.PI}
 }
 return c;
}
export function tags(g:T.Object3D,i:number) {
 const t=group(g);
 const face=group(t);
 block(face,.427,.209,.044,gold,0,0,0);
 paint(face,.412,.196,0,0,.023,(c,w,h)=>{
  const ink="#28192c", cream="#fff2c6";
  card(c,w,h,i===1?"#104951":ink,"#efb654");
  label(c,["SMALL","MEDIUM","LARGE"][i],w*.5,h*.237,h*.21,w*.75,cream);
  label(c,["$4","$7.50","$8"][i],w*.5,h*.651,h*.545,w*.83,"#ffde6d");
 },512);
 const accent=group(t);
 for(const j of [-1,1]) {
  block(accent,.428,.011,.01,bulb,0,.101*j,.028);
  block(accent,.011,.202,.01,bulb,.207*j,0,.028);
 }
 return {t,face,accent};
}
export function blackboard(g:T.Object3D) {
 const b=group(g,1.676,1.32,.034);
 block(b,.942,1.026,.105,dark,0,0,0,.045);
 block(b,.914,.988,.094,gold,0,0,.023,.03);
 block(b,.882,.966,.078,teal,0,0,.041);
 const panel=paint(b,.854,.94,0,0,.083,(c,w,h)=>{
   const cream="#fff0bb",yell="#ffca49";
   card(c,w,h,"#11363c","#c49650");
   for(let j=0;j<700;j++){
    c.fillStyle="#bee7d50b";c.fillRect(rand(j)*w,rand(3*j)*h,32*rand(j),2);
   }
   label(c,"MENU",w*.5,h*.145,h*.143,w*.62,yell,"Georgia");
   for(const s of [-1,1])star(c,w*(.5+.355*s),h*.14,36,yell,4);
   for(const at of [.243,.79]){c.fillStyle="#cf9756";c.fillRect(w*.1,h*at,w*.80,4)}
   for(const [idx,word,money] of [[0,"Small","$4"],[2,"Large","$8"]] as const) {
    const y=(.354+idx*.162)*h;
    label(c,word,w*.308,y,.099*h,w*.44,cream,"Georgia");
    label(c,money,w*.733,y,.112*h,w*.335,cream,"Georgia");
   }
   label(c,"FRESHLY POPPED",w*.5,h*.88,.065*h,w*.79,"#fab954","Georgia");
 },768);
 const medium=paint(b,.733,.132,0,-.015,.084,(c,w,h)=>{
   label(c,"Medium",w*.252,h*.53,h*.66,w*.48,"#85eadc","Georgia");
   label(c,"$7.50",w*.773,h*.53,h*.77,w*.423,"#ffcd58","Georgia");
 },768);
 block(b,.93,.044,.18,gold,0,-.489,.066);
 return {medium,panel};
}
export function showSign(c:Ctx,w:number,h:number,text:string) {
 card(c,w,h,"#96223a","#ffbe4d");
 for(const s of [-1,1]) {
   const x=w*(.5+.437*s);
   star(c,x,h*.514,h*.161,"#ffdc78");
   for(let j=0;j<3;j++){c.fillStyle="#ffd482";c.fillRect(x-w*.041,h*(.19+j*.32),w*.082,h*.018)}
 }
 label(c,text,w*.5,h*.568,h*.677,w*.752,"#ffcb6b","Georgia","#4d1927");
 label(c,text,w*.5,h*.522,h*.677,w*.752,"#fff6cc","Georgia","#4d1927");
}
