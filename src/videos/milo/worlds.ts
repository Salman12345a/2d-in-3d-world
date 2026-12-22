import * as T from "three";
import type {WorldHandle} from "../../shorts_pbr";
import {group,ball,flat} from "./kit";
import {windowAt as env,actors,scene} from "./story";
import {kitchen,spill,inside} from "./kitchen";
import {home,cafe} from "./places";
import {vault} from "./vault";
export function all():WorldHandle{
 const root=new T.Group();
 const builders={kitchen,spill,inside,home,cafe,vault};
 const spaces=new Map<string,{root:T.Group,update:(f:number)=>void}>();
 for(const [key,build] of Object.entries(builders)){
   const r=group(root);spaces.set(key,{root:r,update:build(r)})
 }
 // The kitchen worktop sits between the actor plane and a hand in depth.
 // Use the same wrist target for the visible end of a curved foreground sleeve.
 const sleeveInk=flat("#361525");
 const axis=new T.Vector3(0,1,0);
 const segment=new T.CylinderGeometry(.012,.012,1,10);
 const sleeves=[-1,1].map(side=>{
   const holder=group(root);
   const parts=Array.from({length:12},()=>{
     const m=new T.Mesh(segment,sleeveInk);holder.add(m);return m;
   });
   return {holder,parts,side};
 });
 const finger=group(root);
 const tip=new T.Mesh(new T.CylinderGeometry(.009,.009,.061,12),sleeveInk);
 tip.position.y=-.029;finger.add(tip);ball(finger,0,-.059,0,.009,sleeveInk);
 const hands=Array.from({length:8},()=>ball(root,0,0,0,.025,flat("#351a27")));
 return {id:"all",root,update(f){
  const active=scene(f);
  for(const [name,g] of spaces){g.root.visible=name===active;if(g.root.visible)g.update(f)}
  let i=0;hands.forEach(h=>h.visible=false);
  const cast=actors(f);
  const point=env(f,664,671,724,733);
  const pull=env(f,859,868,884,891);
  finger.visible=false;
  sleeves.forEach(({holder,parts,side},k)=>{
    const amount=side>0?Math.max(pull,point):pull;
    const hand=cast[0]?.hands?.[k];
    holder.visible=amount>.084 && !!hand;
    if(!holder.visible||!hand)return;
    const wrist=new T.Vector3(...hand);
    wrist.z+=.015;
    const shoulder=new T.Vector3(-.257+side*.147,1.114+pull*.045,.084);
    const elbow=new T.Vector3(shoulder.x+side*(point>.01?.27:.135)*amount,1.124+.122*pull,.314);
    const curve=new T.QuadraticBezierCurve3(shoulder,elbow,wrist);
    const pts=curve.getPoints(parts.length);
    parts.forEach((part,j)=>{
      const v=pts[j+1].clone().sub(pts[j]);
      part.position.copy(pts[j]).lerp(pts[j+1],.5);
      const radius=.646+.354*amount;
      part.scale.set(radius,v.length()+.005,radius);
      part.quaternion.setFromUnitVectors(axis,v.normalize());
    });
    if(point>.01){
      finger.visible=true;finger.position.copy(wrist);
      finger.rotation.z=-.44;finger.rotation.x=-.57;
      finger.scale.setScalar(point);
    }
  });
  for(const a of cast)if(a.hands) for(const p of a.hands){
   if(p[2]<.231||i>=hands.length)continue;
   const h=hands[i++];h.visible=true;h.position.set(...p);h.position.z+=.015
  }
 }};
}
