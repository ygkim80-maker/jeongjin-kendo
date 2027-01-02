import * as T from 'three';
import {planShinaiRepair} from './shinai-repair.js';
import {solveKendoElbow} from './kendo-arm.js';

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1,0);
const smooth=x=>{x=T.MathUtils.clamp(x,0,1);return x*x*(3-2*x);};
const segment=(p,a,b)=>{const d=b.clone().sub(a),t=T.MathUtils.clamp(p.clone().sub(a).dot(d)/d.lengthSq(),0,1);return {t,distance:p.distanceTo(a.clone().addScaledVector(d,t))};};
const transform=(position,rotation=new T.Quaternion(),scale=V(1,1,1))=>new T.Matrix4().compose(position,rotation,scale);

/** A bind-space anatomical cage for this one inspected, fused candidate.
 * Limb transforms fit complete segments; connected sleeve/hakama vertices are
 * blended across them. No detached replacement arms/legs are drawn.
 */
export function createGameRig(source,{white=false}={}){
  const g=source.geometry.clone(),positions=g.getAttribute('position');
  const plan=planShinaiRepair(g);
  const shaftAxis=plan.end.clone().sub(plan.start).normalize();
  const oldHandleVertex=id=>{
    const p=new T.Vector3().fromBufferAttribute(positions,id).sub(plan.start),along=p.dot(shaftAxis);
    return along>=-.31&&along<=.04&&p.addScaledVector(shaftAxis,-along).length()<.034;
  };
  // The source also contains a short handle below the removed blade. It was
  // being skinned with the gloves/chest while the real rigid shinai moved
  // separately, producing a bent second section in close-up slow replays.
  const oldHandleFaces=new Set();
  for(let i=0;i<plan.kept.length;i+=3)if(plan.kept.slice(i,i+3).every(oldHandleVertex))oldHandleFaces.add(i);
  // Equipment silhouettes, not unarmoured human proportions: broaden the do
  // and enlarge the men without moving the weapon or the glove landmarks.
  for(let i=0;i<positions.count;i++){
    let x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i);
    const helmet=smooth((y-.44)/.12),body=smooth((y+.16)/.12)*(1-smooth((y-.34)/.11))*(1-smooth((z-.10)/.12));
    x=-.04+(x+.04)*(1+helmet*.20+body*.12);
    z=-.10+(z+.10)*(1+helmet*.20+body*.30);
    y=.70+(y-.70)*(1+helmet*.18);
    positions.setXYZ(i,x,y,z);
  }
  const kept=[];
  for(let i=0;i<plan.kept.length;i+=3){
    if(oldHandleFaces.has(i))continue;
    const tri=plan.kept.slice(i,i+3),ys=tri.map(id=>positions.getY(id));
    // Replace the trouser-like split surface with a single pleated garment;
    // retain the original bare feet below its hem.
    if(ys.reduce((s,y)=>s+y,0)/3>=.02||ys.every(y=>y<-.87))kept.push(...tri);
  }
  g.setIndex(kept);g.computeVertexNormals();g.computeBoundingBox();
  const sole=g.boundingBox.min.y,axis=plan.end.clone().sub(plan.start).normalize();
  const rear=plan.start.clone().addScaledVector(axis,-.26),front=rear.clone().addScaledVector(axis,.19);
  const root=new T.Bone();root.name='root';
  const bones=[root],rest=[],world=[];
  function bone(name,parent,p,q=new T.Quaternion()){
    const b=new T.Bone();b.name=name;parent.add(b);
    const w=transform(p,q),local=parent.matrixWorld.clone().invert().multiply(w);
    local.decompose(b.position,b.quaternion,b.scale);root.updateMatrixWorld(true);
    const id=bones.length;bones.push(b);rest[id]=w.clone();world[id]=w;return {id,b,p:p.clone()};
  }
  root.updateMatrixWorld(true);rest[0]=world[0]=new T.Matrix4();
  const pelvis=bone('pelvis',root,V(0,-.12,0));
  const chest=bone('chest',pelvis.b,V(0,.28,0));
  const head=bone('head',chest.b,V(0,.65,0));
  const grip=bone('twoHandGrip',chest.b,rear,new T.Quaternion().setFromUnitVectors(Y,axis));
  const arms=[];
  for(const [i,sign] of [-1,1].entries()){
    const s=V(sign*.26,.39,.01),e=V(sign*.29,.13,.16),w=i?front:rear;
    const upper=bone(`${i?'right':'left'}UpperArm`,chest.b,s,new T.Quaternion().setFromUnitVectors(Y,e.clone().sub(s).normalize()));
    const lower=bone(`${i?'right':'left'}Forearm`,upper.b,e,new T.Quaternion().setFromUnitVectors(Y,w.clone().sub(e).normalize()));
    const hand=bone(`${i?'right':'left'}Hand`,lower.b,w);
    arms.push({sign,s,e,w,upper,lower,hand,lengths:[s.distanceTo(e),e.distanceTo(w)]});
  }
  const legs=[];
  for(const [i,sign] of [-1,1].entries()){
    // Measured from the actual asset, whose feet sit behind its origin and
    // whose left/right stance is asymmetric. Generic centred anchors folded
    // the hakama around a knee that was not inside the original leg surface.
    const h=V(i?.16:-.18,-.12,-.10),k=V(i?.173:-.204,-.55,-.14),a=V(i?.251:-.349,sole+.045,-.16);
    const upper=bone(`${i?'right':'left'}Thigh`,pelvis.b,h,new T.Quaternion().setFromUnitVectors(Y,k.clone().sub(h).normalize()));
    const lower=bone(`${i?'right':'left'}Shin`,upper.b,k,new T.Quaternion().setFromUnitVectors(Y,a.clone().sub(k).normalize()));
    const foot=bone(`${i?'right':'left'}Foot`,lower.b,a);legs.push({h,k,a,upper,lower,foot});
  }
  for(const [i,l] of legs.entries())l.drape=bone(`${i?'right':'left'}Hakama`,pelvis.b,l.h,new T.Quaternion().setFromUnitVectors(Y,l.a.clone().sub(l.h).normalize()));
  const ids=[],weights=[];
  for(let i=0;i<positions.count;i++){
    const p=new T.Vector3().fromBufferAttribute(positions,i),blend=new Map();
    const add=(id,w)=>{if(w>0)blend.set(id,(blend.get(id)||0)+w);};
    if(p.y<-.10){
      const leg=1-smooth((p.y+.65)/.55),right=smooth((p.x+.10)/.20);
      add(pelvis.id,1-leg);
      for(let j=0;j<2;j++){
        const l=legs[j],side=j?right:1-right,foot=1-smooth((p.y-(sole+.055))/.065);
        // Long hakama panels drape from hip to ankle rather than making a
        // sharp hinge at the anatomical knee hidden under the cloth.
        add(l.drape.id,leg*side*(1-foot));add(l.foot.id,leg*side*foot);
      }
    }else{
      const helmet=smooth((p.y-.40)/.17),trunk=1-helmet;
      let nearest=null;
      for(const a of arms){const u=segment(p,a.s,a.e),l=segment(p,a.e,a.w),d=Math.min(u.distance,l.distance);if(!nearest||d<nearest.d)nearest={a,u,l,d};}
      const sleeve=(1-smooth((nearest.d-.07)/.15))*smooth((p.y+.06)/.14)*(1-smooth((p.y-.40)/.13));
      const outside=Math.max(smooth((Math.abs(p.x)-.13)/.10),smooth((p.z-.10)/.13));
      const arm=trunk*sleeve*outside;
      const line=segment(p,rear,plan.end).distance;
      const shaft=smooth((p.y-.18)/.10)*(1-smooth((line-.045)/.055));
      // Both padded fists are rigid around the handle. Partial chest weights
      // stretched their palms into ribbons when the common grip rotated.
      const glove=smooth((p.z-.15)/.055)*(1-smooth((Math.abs(p.x+.02)-.13)/.065))*smooth((p.y+.055)/.045)*(1-smooth((p.y-.27)/.06));
      const hand=Math.max(shaft,glove)*trunk;
      add(head.id,helmet);add(grip.id,hand);
      // The cuff bridges the grip and forearm. Chest weights here pin part
      // of the same cuff to the torso when the hand moves forward.
      const cuff=smooth(nearest.l.t)* (1-smooth((nearest.l.distance-.075)/.10));
      const elbowBlend=nearest.l.distance<nearest.u.distance?smooth(nearest.l.t):0;
      const remaining=trunk-hand;
      const armShare=trunk>0?arm/trunk:0;
      const forearmShare=Math.max(armShare*elbowBlend,cuff);
      const upperShare=Math.min(armShare*(1-elbowBlend),1-forearmShare);
      add(chest.id,remaining*(1-upperShare-forearmShare));
      add(nearest.a.upper.id,remaining*upperShare);
      add(nearest.a.lower.id,remaining*forearmShare);
    }
    const top=[...blend].sort((a,b)=>b[1]-a[1]).slice(0,4),sum=top.reduce((s,v)=>s+v[1],0)||1;
    for(let k=0;k<4;k++){ids.push(top[k]?.[0]||0);weights.push((top[k]?.[1]||0)/sum);}
  }
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  const commonHands=g.getAttribute('skinIndex'),separateHands=commonHands.clone();
  for(let i=0;i<positions.count;i++){const p=V().fromBufferAttribute(positions,i),arm=p.distanceTo(rear)<=p.distanceTo(front)?arms[0]:arms[1];for(let j=0;j<4;j++)if(commonHands.array[i*4+j]===grip.id)separateHands.array[i*4+j]=arm.hand.id;}
  const bindGripInverse=new T.Quaternion().setFromUnitVectors(Y,axis).invert();
  const mesh=new T.SkinnedMesh(g,source.material.clone());mesh.add(root);mesh.updateMatrixWorld(true);mesh.bind(new T.Skeleton(bones));mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;
  const clothPositions=[],clothUV=[],clothIndices=[],clothBones=[],clothWeights=[],rows=16,segments=72;
  for(let row=0;row<=rows;row++)for(let i=0;i<=segments;i++){
    const t=row/rows,a=i/segments*Math.PI*2,pleat=Math.cos(a*14),fold=1+.075*pleat*t;
    clothPositions.push(-.04+Math.sin(a)*(.245+.165*t)*fold,.02-(.89*t),-.10+Math.cos(a)*(.185+.115*t)*fold);
    clothUV.push(i/segments*3,t*5);
    const left=1-smooth((Math.sin(a)+.8)/1.6),hem=smooth(t)*.55;
    clothBones.push(pelvis.id,legs[0].drape.id,legs[1].drape.id,0);clothWeights.push(1-hem,hem*left,hem*(1-left),0);
  }
  for(let row=0;row<rows;row++)for(let i=0;i<segments;i++){const a=row*(segments+1)+i,b=a+segments+1;clothIndices.push(a,a+1,b,b,a+1,b+1);}
  const clothGeometry=new T.BufferGeometry();clothGeometry.setAttribute('position',new T.Float32BufferAttribute(clothPositions,3));clothGeometry.setAttribute('uv',new T.Float32BufferAttribute(clothUV,2));clothGeometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(clothBones,4));clothGeometry.setAttribute('skinWeight',new T.Float32BufferAttribute(clothWeights,4));clothGeometry.setIndex(clothIndices);clothGeometry.computeVertexNormals();
  const fabric=new T.MeshStandardMaterial({color:white?'#dfded3':'#172a45',roughness:.92,side:T.DoubleSide});
  if(typeof document!=='undefined'){
    const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#e9e9e5';ctx.fillRect(0,0,128,128);
    for(let i=0;i<128;i+=3){ctx.strokeStyle=i%2?'#bcbfba':'#d4d6cf';ctx.lineWidth=.45;ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,128);ctx.moveTo(0,i);ctx.lineTo(128,i);ctx.stroke();}
    const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;fabric.map=map;fabric.bumpMap=map;fabric.bumpScale=.003;
  }
  const hakama=new T.SkinnedMesh(clothGeometry,fabric);hakama.name='continuous-pleated-hakama';mesh.add(hakama);hakama.bind(mesh.skeleton,mesh.bindMatrix);hakama.castShadow=hakama.receiveShadow=true;hakama.frustumCulled=false;
  const scratch=new T.Matrix4();
  function setWorld(node,matrix){
    world[node.id]=matrix;
    const parent= bones.indexOf(node.b.parent),parentWorld=world[parent]||new T.Matrix4();
    // Non-uniform parent scaling creates a shear in the child's local matrix.
    // Decomposing it into TRS discarded that shear and bent the knees twice.
    // Preserve the exact local matrix so the solved joint stays on its target.
    scratch.copy(parentWorld).invert().multiply(matrix);
    node.b.matrixAutoUpdate=false;node.b.matrix.copy(scratch);
  }
  function fit(node,a,b,restA,restB){
    const d=b.clone().sub(a),length=d.length(),restLength=restA.distanceTo(restB);
    setWorld(node,transform(a,new T.Quaternion().setFromUnitVectors(Y,d.normalize()),V(1,length/restLength,1)));
  }
  function constrainGrip(hand,direction){
    // Both fists move with the same handle. Limit their common position
    // before solving the elbows so the forearms never have to chase it.
    for(let pass=0;pass<8;pass++)for(const [i,arm] of arms.entries()){
      const reach=arm.lengths[0]+arm.lengths[1];
      const offset=hand.clone().addScaledVector(direction,i*.19).sub(arm.s);
      const distance=offset.length();
      if(distance>reach)hand.addScaledVector(offset,reach/distance-1);
    }
    return hand;
  }
  function update({hand,tip,feet,wrists=null,footRotation=new T.Quaternion(),lowerRotation=new T.Quaternion(),headRotation=new T.Quaternion()}){
    if(g.getAttribute('skinIndex')!==(wrists?separateHands:commonHands))g.setAttribute('skinIndex',wrists?separateHands:commonHands);
    world[0]=new T.Matrix4();setWorld(pelvis,transform(pelvis.p,lowerRotation));setWorld(chest,rest[chest.id]);
    setWorld(head,transform(head.p,headRotation));
    const direction=tip.clone().sub(hand).normalize(),rotation=new T.Quaternion().setFromUnitVectors(Y,direction);
    setWorld(grip,transform(hand,rotation));
    for(let i=0;i<2;i++){
      const a=arms[i],w=wrists?.[i]??hand.clone().addScaledVector(direction,i*.19),e=solveKendoElbow(a.s,w,a.lengths);
      setWorld(a.upper,transform(a.s,new T.Quaternion().setFromUnitVectors(Y,e.clone().sub(a.s).normalize())));
      setWorld(a.lower,transform(e,new T.Quaternion().setFromUnitVectors(Y,w.clone().sub(e).normalize())));
      setWorld(a.hand,transform(w,wrists?rotation.clone().multiply(bindGripInverse):rotation));
      const l=legs[i],ankle=feet[i],knee=l.h.clone().lerp(ankle,.5);knee.z+=.018;
      fit(l.upper,l.h,knee,l.h,l.k);fit(l.lower,knee,ankle,l.k,l.a);setWorld(l.foot,transform(ankle,footRotation));
      // Cloth hangs from the waist; it is not a second stretched shin bone.
      // Keep the long skirt vertical while allowing a restrained hem sway.
      const sway=ankle.clone().sub(l.a);sway.y=0;sway.x=T.MathUtils.clamp(sway.x,-.22,.22)*.4;sway.z=T.MathUtils.clamp(sway.z,-.52,.52)*.85;
      const drape=transform(l.h.clone().add(sway),lowerRotation).multiply(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(Y,l.a.clone().sub(l.h).normalize())));
      setWorld(l.drape,drape);
    }
    root.updateMatrixWorld(true);mesh.skeleton.update();
  }
  function diagnostics(){
    let finite=true,maxDisplacement=0;const p=V();
    for(let i=0;i<positions.count;i++){p.fromBufferAttribute(positions,i);const before=p.clone();mesh.applyBoneTransform(i,p);finite&&=p.toArray().every(Number.isFinite);maxDisplacement=Math.max(maxDisplacement,p.distanceTo(before));}
    return {finite,maxDisplacement,bones:bones.length,removedHandleTriangles:oldHandleFaces.size};
  }
  return {mesh,hakama,head,update,constrainGrip,diagnostics,sole,rear,front,legs,arms,grip};
}
