import * as T from 'three';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1,0);
const smooth=x=>{x=T.MathUtils.clamp(x,0,1);return x*x*(3-2*x);};
function segment(p,a,b){const d=b.clone().sub(a),t=T.MathUtils.clamp(p.clone().sub(a).dot(d)/d.lengthSq(),0,1);return {t,d:p.distanceTo(a.clone().addScaledVector(d,t))};}
export function createOfficialRig(source){
  const geometry=source.geometry.clone();geometry.computeBoundingBox();const sole=geometry.boundingBox.min.y;
  const root=new T.Bone();root.name='officialRoot';const bones=[root],arms=[];
  for(const [i,sign] of [-1,1].entries()){
    const s=V(sign*.26,.50,0),e=V(sign*.31,.22,.015),w=i?V(.14,.32,.19):V(-.33,-.08,.04);
    const upper=new T.Bone(),lower=new T.Bone(),hand=new T.Bone();upper.name=`official${i?'Right':'Left'}Upper`;lower.name=`official${i?'Right':'Left'}Forearm`;hand.name=`official${i?'Right':'Left'}Hand`;
    root.add(upper);upper.add(lower);lower.add(hand);
    upper.position.copy(s);lower.position.copy(e).sub(s);hand.position.copy(w).sub(e);
    const first=bones.length;bones.push(upper,lower,hand);arms.push({s,e,w,upper,lower,hand,first,sign});
  }
  const indices=[],weights=[],p=geometry.getAttribute('position');
  for(let i=0;i<p.count;i++){
    const point=new T.Vector3().fromBufferAttribute(p,i);let best;
    for(const a of arms){const u=segment(point,a.s,a.e),l=segment(point,a.e,a.w),d=Math.min(u.d,l.d);if(!best||d<best.d)best={a,u,l,d};}
    const external=Math.max(smooth((Math.abs(point.x)-.16)/.12),smooth((point.z-.08)/.13)*smooth((point.y+.02)/.14)*(1-smooth((point.y-.42)/.12)));
    const influence=external*(1-smooth((best.d-.065)/.14))*(1-smooth((point.y-.48)/.15))*smooth((point.y+.17)/.15);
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
  function update(targets,rotations){
    for(let i=0;i<2;i++){
      const a=arms[i],w=targets[i],axis=w.clone().sub(a.s),distance=axis.length();axis.normalize();
      const pole=V(a.sign*.5,.02,.12);pole.addScaledVector(axis,-pole.dot(axis)).normalize();
      const length=Math.max(.275,distance*.51),height=Math.sqrt(Math.max(.001,length*length-distance*distance/4));
      const e=a.s.clone().lerp(w,.5).addScaledVector(pole,height);
      const upper=segmentMatrix(a.s,e,a.s,a.e),lower=segmentMatrix(e,w,a.e,a.w),hand=new T.Matrix4().compose(w,rotations[i],V(1,1,1));
      // Bind rotations are identity, so segment matrices directly move source
      // offsets from their anatomical pivots into the posed arm directions.
      worldBone(a.upper,new T.Matrix4(),upper);worldBone(a.lower,upper,lower);worldBone(a.hand,lower,hand);
    }
    root.updateMatrixWorld(true);mesh.skeleton.update();
  }
  return {mesh,sole,arms,update};
}
