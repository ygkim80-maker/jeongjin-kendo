import * as T from 'three';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1,0);
const smooth=x=>{x=T.MathUtils.clamp(x,0,1);return x*x*(3-2*x);};
function segment(p,a,b){const d=b.clone().sub(a),t=T.MathUtils.clamp(p.clone().sub(a).dot(d)/d.lengthSq(),0,1);return {t,d:p.distanceTo(a.clone().addScaledVector(d,t))};}
export function createOfficialRig(source){
  const geometry=source.geometry.clone();geometry.computeBoundingBox();const sole=geometry.boundingBox.min.y;
  const root=new T.Bone();root.name='officialRoot';const bones=[root],arms=[];
  for(const [i,sign] of [-1,1].entries()){
    // Source arm cross-sections were measured from the GLB. The hanging arm
    // is behind the origin (z≈-.17), while the bent forearm reaches z≈+.18.
    const s=V(sign*.235,.54,-.12),e=i?V(.315,.23,-.12):V(-.295,.24,-.17),w=i?V(.25,.27,.185):V(-.315,-.06,-.09);
    const upper=new T.Bone(),lower=new T.Bone(),hand=new T.Bone();upper.name=`official${i?'Right':'Left'}Upper`;lower.name=`official${i?'Right':'Left'}Forearm`;hand.name=`official${i?'Right':'Left'}Hand`;
    root.add(upper);upper.add(lower);lower.add(hand);
    upper.position.copy(s);lower.position.copy(e).sub(s);hand.position.copy(w).sub(e);
    const first=bones.length;bones.push(upper,lower,hand);arms.push({s,e,w,upper,lower,hand,first,sign});
  }
  const legs=[-1,1].map(sign=>{
    const hip=new T.Bone(),knee=new T.Bone();
    hip.position.set(sign*.10,-.14,-.07);
    knee.position.set(sign*.035,-.40,-.02);
    root.add(hip);hip.add(knee);
    const first=bones.length;
    bones.push(hip,knee);
    return {hip,knee,first};
  });
  const indices=[],weights=[],p=geometry.getAttribute('position');
  for(let i=0;i<p.count;i++){
    const point=new T.Vector3().fromBufferAttribute(p,i);let best;
    if(point.y<-.20){
      const leg=legs[point.x<0?0:1];
      const legWeight=smooth((-.20-point.y)/.17);
      const shinWeight=smooth((-.46-point.y)/.17);
      indices.push(0,leg.first,leg.first+1,0);
      weights.push(1-legWeight,legWeight*(1-shinWeight),legWeight*shinWeight,0);
      continue;
    }
    for(const a of arms){const u=segment(point,a.s,a.e),l=segment(point,a.e,a.w),d=Math.min(u.d,l.d);if(!best||d<best.d)best={a,u,l,d};}
    // Torso front is never an arm influence. Only the raised right forearm
    // projects in front of the shirt in the source pose.
    const forward=smooth((point.z-.16)/.055)*smooth((point.x-.08)/.10)*(1-smooth((point.x-.34)/.10))*smooth((point.y-.12)/.10)*(1-smooth((point.y-.38)/.07));
    const external=Math.max(smooth((Math.abs(point.x)-.17)/.07),forward);
    const raisedForearm=point.x>.10&&point.y>.14&&point.y<.39&&point.z>.075;
    const influence=raisedForearm?1:external*(1-smooth((best.d-.085)/.12))*(1-smooth((point.y-.54)/.12))*(point.y>-.20?1:0);
    const fore=best.l.d<best.u.d?smooth(best.l.t):0,glove=smooth((best.l.t-.65)/.28)*(best.l.d<.075?1:0);
    indices.push(0,best.a.first,best.a.first+1,best.a.first+2);weights.push(1-influence,influence*(1-fore),influence*fore*(1-glove),influence*fore*glove);
  }
  geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  const mesh=new T.SkinnedMesh(geometry,source.material.clone());mesh.add(root);mesh.updateMatrixWorld(true);mesh.bind(new T.Skeleton(bones));mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;
  const rest=bones.map(b=>b.matrixWorld.clone());
  function worldBone(b,parentMatrix,matrix){b.matrixAutoUpdate=false;b.matrix.copy(parentMatrix).invert().multiply(matrix);}
  function segmentMatrix(start,end,originalStart,originalEnd){
    const from=originalEnd.clone().sub(originalStart),to=end.clone().sub(start),rotation=new T.Quaternion().setFromUnitVectors(from.clone().normalize(),to.clone().normalize());
    // Uniform reach correction avoids shearing the thin shirt sleeves.
    const scale=to.length()/from.length();return new T.Matrix4().compose(start,rotation,V(scale,scale,scale));
  }
  function update(targets,rotations,gait,pose={}){
    for(let i=0;i<2;i++){
      const a=arms[i],w=targets[i],axis=w.clone().sub(a.s),distance=axis.length();axis.normalize();
      // Measured unequal limb lengths; elbows flex forward rather than sideways.
      const pole=V(a.sign*.035,0,.50);pole.addScaledVector(axis,-pole.dot(axis));
      if(pole.lengthSq()<1e-8)pole.set(0,0,1);pole.normalize();
      const upperLength=a.s.distanceTo(a.e),lowerLength=a.e.distanceTo(a.w);
      const reach=Math.max(distance,1e-6),stretch=Math.max(1,reach/(upperLength+lowerLength));
      const l1=upperLength*stretch,l2=lowerLength*stretch;
      const along=T.MathUtils.clamp((reach*reach+l1*l1-l2*l2)/(2*reach),0,l1);
      const height=Math.sqrt(Math.max(0,l1*l1-along*along));
      const e=pose.elbows?.[i]??a.s.clone().addScaledVector(axis,along).addScaledVector(pole,height);
      const upper=segmentMatrix(a.s,e,a.s,a.e),lower=segmentMatrix(e,w,a.e,a.w);
      const wristRotation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(lower));
      if(pose.handTurns?.[i])wristRotation.multiply(pose.handTurns[i]);
      const hand=new T.Matrix4().compose(w,wristRotation,V(1,1,1));
      // Bind rotations are identity, so segment matrices directly move source
      // offsets from their anatomical pivots into the posed arm directions.
      worldBone(a.upper,new T.Matrix4(),upper);worldBone(a.lower,upper,lower);worldBone(a.hand,lower,hand);
    }
    for(const [index,{hip,knee}] of legs.entries()){
      const phase=(gait?.phase??0)+index*Math.PI;
      const stride=Math.sin(phase)*(gait?.amount??0);
      hip.rotation.x=stride*(gait?.forward??0)*.20;
      hip.rotation.z=-stride*(gait?.side??0)*.18;
      knee.rotation.x=Math.max(0,Math.cos(phase))*(gait?.amount??0)*.16;
    }
    root.updateMatrixWorld(true);mesh.skeleton.update();
  }
  return {mesh,sole,arms,update};
}
