// 모형을 만드는 부품. 색을 점마다 칠해 한 덩어리로 합쳐서 폰에서도 가볍게 돈다
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
let sd=7;export const seed=n=>{sd=n*7919+13},R=()=>{sd=(sd*16807)%2147483647;return sd/2147483647},rr=(a,b)=>a+(b-a)*R();
const V=(x,y,z)=>new T.Vector3(x,y,z),C=new T.Color();
export const grp=(p,x=0,y=0,z=0,ry=0,s=1)=>{const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;g.scale.setScalar(s);p?.add(g);return g};
export const add=(p,g,c,x=0,y=0,z=0,glow)=>{const o=new T.Mesh(g);o.userData.c=c;o.userData.glow=glow;o.position.set(x,y,z);p.add(o);return o};
const SG=r=>r<.09?[8,6]:r<.24?[14,10]:r<.6?[20,14]:[28,18];
export const sph=(p,r,c,x,y,z,sx=1,sy=1,sz=1,glow)=>{const s=SG(r*Math.max(sx,sy)),o=add(p,new T.SphereGeometry(r,s[0],s[1]),c,x,y,z,glow);o.scale.set(sx,sy,sz);return o};
export const box=(p,w,h,d,c,x,y,z,r,glow)=>{const m=Math.min(w,h,d);return add(p,m<.07||r===0?new T.BoxGeometry(w,h,d):new RoundedBoxGeometry(w,h,d,m>.5?3:2,Math.min(r??m*.25,m*.48)),c,x,y,z,glow)};
export const cyl=(p,a,b,h,c,x,y,z,s=20,glow)=>add(p,new T.CylinderGeometry(a,b,h,s),c,x,y,z,glow);
export const cone=(p,r,h,c,x,y,z,s=16)=>add(p,new T.ConeGeometry(r,h,s),c,x,y,z);
export const limb=(p,a,b,r,c)=>{const A=V(...a),B=V(...b),d=B.clone().sub(A),o=add(p,new T.CapsuleGeometry(r,d.length(),5,12),c);o.position.copy(A).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o};
export const tube=(p,pts,r,c,n=18,s=8)=>add(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q=>V(...q))),n,r,s),c);
export const lathe=(p,pts,c,x=0,y=0,z=0,s=26)=>{if(pts[0][1]>pts.at(-1)[1])pts=[...pts].reverse();return add(p,new T.LatheGeometry(new T.SplineCurve(pts.map(q=>new T.Vector2(...q))).getPoints(22),s),c,x,y,z)};
export const ring=(p,R_,r,c,x,y,z,a=Math.PI*2)=>add(p,new T.TorusGeometry(R_,r,8,26,a),c,x,y,z);
export const flat=(p,pts,d,c,x,y,z)=>{const s=new T.Shape(pts.map(q=>new T.Vector2(...q)));return add(p,new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}),c,x,y,z)};
const fix=(g)=>{let q=g.index?g.toNonIndexed():g;for(const k of Object.keys(q.attributes))if(!['position','normal'].includes(k))q.deleteAttribute(k);return q};
// 관절(userData.j)은 남기고 나머지를 합친다
export function bake(root,mat,glowMat){root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),G=[[],[]],js=[];(function go(o){for(const c of[...o.children]){if(c.userData.j){js.push([c,o]);continue}if(c.isMesh&&c.userData.c!==undefined){const g=fix(c.geometry.clone());g.applyMatrix4(inv.clone().multiply(c.matrixWorld));if(c.matrixWorld.determinant()<0){const a=g.attributes.position.array,b=g.attributes.normal.array;for(let i=0;i<a.length;i+=9)for(let k=0;k<3;k++){let t=a[i+k];a[i+k]=a[i+3+k];a[i+3+k]=t;t=b[i+k];b[i+k]=b[i+3+k];b[i+3+k]=t}}const n=g.attributes.position.count,u=new Uint8Array(n*3);C.set(c.userData.c);for(let i=0;i<n;i++){u[i*3]=C.r*255;u[i*3+1]=C.g*255;u[i*3+2]=C.b*255}g.setAttribute('color',new T.BufferAttribute(u,3,true));G[c.userData.glow?1:0].push(g)}go(c)}})(root);
 const jm=js.map(([j])=>[j,inv.clone().multiply(j.matrixWorld)]);for(const c of[...root.children])root.remove(c);G.forEach((g,i)=>{if(!g.length)return;const m=new T.Mesh(mergeGeometries(g),i?glowMat:mat);m.castShadow=!i;m.receiveShadow=!i;root.add(m);g.forEach(x=>x.dispose())});for(const[j,m]of jm){m.decompose(j.position,j.quaternion,j.scale);root.add(j);bake(j,mat,glowMat)}return root}
// 관절을 만든다: 좌표는 몸 전체 기준으로 쓰면 된다
export const joint=(g,name,x,y,z)=>{const j=new T.Group();j.position.set(x,y,z);j.userData.j=name;g.add(j);const i=new T.Group();i.position.set(-x,-y,-z);j.add(i);(g.userData.J||={})[name]=j;return i};
