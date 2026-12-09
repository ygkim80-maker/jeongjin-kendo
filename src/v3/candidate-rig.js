import {Bone,Skeleton,SkinnedMesh,Uint16BufferAttribute,Float32BufferAttribute,Vector3,Quaternion,Euler} from 'three';
import {planShinaiRepair} from './shinai-repair.js';
import {sampleMen} from './men-sequence.js';
import {solveArm} from './arm-ik.js';
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};

// Conservative torso-only skinning trial for the fused original asset.
// Does not pretend that arms or the embedded weapon are independently rigged.
export function rigCandidateTorso(source){
  const geometry=source.geometry.clone();geometry.computeBoundingBox();
  const {min,max}=geometry.boundingBox,height=max.y-min.y;
  const waist=min.y+height*.43,chestY=min.y+height*.65;
  const pelvis=new Bone();pelvis.name='candidatePelvis';
  const waistBone=new Bone();waistBone.name='candidateWaist';waistBone.position.y=waist;pelvis.add(waistBone);
  const chest=new Bone();chest.name='candidateChest';chest.position.y=chestY-waist;waistBone.add(chest);
  const bones=[pelvis,waistBone,chest],arms=[];
  for(const sign of [-1,1]){
    const shoulder=new Vector3(sign*.26,.39,.01),elbow=new Vector3(sign*.29,.13,.16),wrist=new Vector3(sign*.065,.055,.30);
    const upper=new Bone();upper.name=sign<0?'leftUpperArm':'rightUpperArm';upper.position.copy(shoulder).sub(new Vector3(0,chestY,0));chest.add(upper);
    const lower=new Bone();lower.name=sign<0?'leftForearm':'rightForearm';lower.position.copy(elbow).sub(shoulder);upper.add(lower);
    const hand=new Bone();hand.name=sign<0?'leftHand':'rightHand';hand.position.copy(wrist).sub(elbow);lower.add(hand);
    const first=bones.length;bones.push(upper,lower,hand);arms.push({sign,shoulder,elbow,wrist,upper,lower,hand,first});
  }
  const segment=(point,a,b)=>{const d=b.clone().sub(a),t=Math.max(0,Math.min(1,point.clone().sub(a).dot(d)/d.lengthSq()));return {t,distance:point.distanceTo(a.clone().addScaledVector(d,t))};};
  const indices=[],weights=[],positions=geometry.getAttribute('position');
  let shaftPlan=null;try{shaftPlan=planShinaiRepair(geometry);}catch{/* Non-matching geometry stays unmodified. */}
  for(let i=0;i<positions.count;i++){
    const h=(positions.getY(i)-min.y)/height;
    const upper=smooth((h-.43)/.13),top=smooth((h-.65)/.12);
    const point=new Vector3().fromBufferAttribute(positions,i);
    let selection=null;
    for(const arm of arms){
      const a=segment(point,arm.shoulder,arm.elbow),b=segment(point,arm.elbow,arm.wrist);
      const distance=Math.min(a.distance,b.distance);
      if(!selection||distance<selection.distance)selection={arm,a,b,distance};
    }
    // Conservative influence mask: protect head, do shell and lower body.
    const mask=smooth((point.y+.04)/.11)*(1-smooth((point.y-.39)/.12))*smooth((point.z-.06)/.13);
    const influence=mask*(1-smooth((selection.distance-.055)/.10));
    if(influence>.001){
      const {arm,a,b}=selection;
      const bend=b.distance<a.distance?smooth(b.t):0;
      indices.push(2,arm.first,arm.first+1,arm.first+2);
      weights.push(1-influence,influence*(1-bend)*.5,influence*(1-bend)*.5,influence*bend);
    }else{indices.push(0,1,2,0);weights.push(1-upper,upper*(1-top),upper*top,0);}
  }
  if(shaftPlan){
    const axis=shaftPlan.end.clone().sub(shaftPlan.start).normalize();
    for(let i=0;i<positions.count;i++){
      const point=new Vector3().fromBufferAttribute(positions,i),relative=point.clone().sub(shaftPlan.start),t=relative.dot(axis);
      const distance=relative.addScaledVector(axis,-t).length();
      const shaft=(1-smooth((distance-.06)/.14))*smooth((point.y-.10)/.16);
      const hands=(1-smooth((Math.abs(point.x)-.07)/.18))*smooth((point.z-.12)/.12)*(1-smooth((point.y-.24)/.15))*smooth((point.y+.08)/.12);
      const w=Math.max(shaft,hands);
      if(w<=0)continue;
      const blend=new Map([[11,w]]);
      for(let k=0;k<4;k++){const id=indices[i*4+k];blend.set(id,(blend.get(id)||0)+weights[i*4+k]*(1-w));}
      const top=[...blend].sort((a,b)=>b[1]-a[1]).slice(0,4),sum=top.reduce((s,v)=>s+v[1],0);
      for(let k=0;k<4;k++){indices[i*4+k]=top[k]?.[0]||0;weights[i*4+k]=(top[k]?.[1]||0)/sum;}
    }
  }
  // Each lower half remains a continuous surface; no detached leg meshes.
  const feet=[new Bone(),new Bone()];
  feet.forEach((bone,i)=>{bone.name=i?'rightFootChain':'leftFootChain';pelvis.add(bone);bones.push(bone);});
  const gripBone=new Bone();gripBone.name='twoHandGrip';gripBone.position.set(0,.055-chestY,.30);chest.add(gripBone);bones.push(gripBone);
  for(let i=0;i<positions.count;i++){
    const y=positions.getY(i);if(y>=waist)continue;
    const w=1-smooth((y-(min.y+height*.22))/(height*.21));
    const side=smooth((positions.getX(i)+.15)/.30);
    indices.splice(i*4,4,0,9,10,0);weights.splice(i*4,4,1-w,w*(1-side),w*side,0);
  }
  geometry.setAttribute('skinIndex',new Uint16BufferAttribute(indices,4));
  geometry.setAttribute('skinWeight',new Float32BufferAttribute(weights,4));
  const mesh=new SkinnedMesh(geometry,source.material);mesh.name='candidate-torso-test';
  mesh.position.copy(source.position);mesh.quaternion.copy(source.quaternion);mesh.scale.copy(source.scale);
  mesh.add(pelvis);source.parent.add(mesh);mesh.updateMatrixWorld(true);
  const skeleton=new Skeleton(bones);mesh.bind(skeleton);
  mesh.castShadow=true;mesh.receiveShadow=true;source.visible=false;
  function pose(time,active,armTrial=false,menTime=null){
    pelvis.position.set(0,0,0);feet.forEach(b=>b.position.set(0,0,0));
    gripBone.position.set(0,.055-chestY,.30);gripBone.quaternion.identity();
    waistBone.rotation.y=active?Math.sin(time*1.3)*.07:0;chest.rotation.x=active?Math.sin(time*1.3)*.012:0;
    const lift=armTrial?(1-Math.cos(time*1.7))*.035:0;
    for(const arm of arms){arm.upper.rotation.set(-lift,0,0);arm.lower.rotation.set(-lift*.35,0,0);arm.hand.quaternion.identity();}
    if(menTime!==null){
      const m=sampleMen(menTime);
      waistBone.rotation.y=0;chest.rotation.x=m.lean;
      // Both wrist goals use one rigid grip transform, preserving hand spacing.
      const grip=new Vector3(0,.055,.30),rotation=new Quaternion().setFromEuler(new Euler(-m.lift*.25+m.finish*.07,0,m.lift*.12));
      const offset=new Vector3(0,m.lift*.085,m.finish*.012-m.lift*.015);
      gripBone.position.add(offset);gripBone.quaternion.copy(rotation);
      for(const arm of arms){
        const target=arm.wrist.clone().sub(grip).applyQuaternion(rotation).add(grip).add(offset);
        const result=solveArm(arm.shoulder,arm.elbow,arm.wrist,target);
        arm.upper.quaternion.copy(result.upperRotation);arm.lower.quaternion.copy(result.lowerRotation);
        arm.hand.quaternion.copy(result.upperRotation).multiply(result.lowerRotation).invert().multiply(rotation);
      }
      pelvis.position.z=m.body;
      feet[0].position.set(0,m.leftLift,m.left-m.body);
      feet[1].position.set(0,m.rightLift,m.right-m.body);
    }
    mesh.updateMatrixWorld(true);skeleton.update();
  }
  function diagnostics(inspectEdges=false){
    let maxLowerDisplacement=0,finite=true;
    const deformed=[];
    const p=new Vector3();
    for(let i=0;i<positions.count;i++){
      p.fromBufferAttribute(positions,i);const original=p.clone();mesh.applyBoneTransform(i,p);
      finite=finite&&p.toArray().every(Number.isFinite);
      if(inspectEdges)deformed.push(p.clone());
      if(original.y<=waist)maxLowerDisplacement=Math.max(maxLowerDisplacement,p.distanceTo(original));
    }
    let maxStretch=1,worstEdge=null;
    if(inspectEdges&&geometry.index){
      const index=geometry.index,a=new Vector3(),b=new Vector3();
      for(let i=0;i<index.count;i+=3)for(let edge=0;edge<3;edge++){
        const ia=index.getX(i+edge),ib=index.getX(i+(edge+1)%3);
        a.fromBufferAttribute(positions,ia);b.fromBufferAttribute(positions,ib);
        const length=a.distanceTo(b);if(length>.003){const ratio=deformed[ia].distanceTo(deformed[ib])/length;if(ratio>maxStretch){maxStretch=ratio;worstEdge={a:a.toArray(),b:b.toArray()};}}
      }
    }
    return {finite,maxLowerDisplacement,maxStretch,worstEdge,vertices:positions.count,bones:bones.length};
  }
  pose(0,false);return {mesh,pose,diagnostics,waist,arms,gripBone};
}
