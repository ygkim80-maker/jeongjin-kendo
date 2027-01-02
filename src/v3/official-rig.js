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
    const external=Math.max(smooth((Math.abs(point.x)-.12)/.06),forward);
    const raisedForearm=point.x>.10&&point.y>.14&&point.y<.39&&point.z>.075;
    const limbSurface=(Math.abs(point.x)>.18&&best.d<.16&&point.y<.54)||raisedForearm;
    const influence=point.y>=.63||(point.y<.12&&Math.abs(point.x)<.265)||(Math.abs(point.x)<.21&&point.z<.075)?0:limbSurface?1:external*(1-smooth((best.d-.085)/.12))*(1-smooth((point.y-.54)/.12))*(point.y>-.20?1:0);
    // Blend only near the elbow, not along the entire forearm: broad
    // upper-arm influence was pulling wrist vertices back into a curved fin.
    const fore=best.l.d<best.u.d?smooth(best.l.t/.06):0,glove=smooth((best.l.t-.88)/.10)*(best.l.d<.075?1:0);
    indices.push(0,best.a.first,best.a.first+1,best.a.first+2);weights.push(1-influence,influence*(1-fore),influence*fore*(1-glove),influence*fore*glove);
  }
  // Keep the authored torso/head and hands. Rebuild the fused sleeve/forearm
  // surfaces so flag rotation cannot pull shirt triangles across the armpit.
  const kept=[],index=geometry.index,vertex=i=>V().fromBufferAttribute(p,i);
  const region=point=>{
    let nearest;for(const a of arms){const u=segment(point,a.s,a.e),l=segment(point,a.e,a.w);const d=Math.min(u.d,l.d);if(!nearest||d<nearest.d)nearest={a,u,l,d};}
    const hand=nearest.l.t>.82&&nearest.l.d<.095;
    const limb=point.y<.60&&point.y>-.20&&(Math.abs(point.x)>(point.y<.10?.265:.21)||(point.x>.15&&point.z>.075&&point.y>.12&&point.y<.4));
    return {hand,limb};
  };
  for(let i=0;i<(index?.count??p.count);i+=3){const tri=[0,1,2].map(j=>index?index.getX(i+j):i+j),r=tri.map(id=>region(vertex(id)));if(r.every(q=>q.hand)||!r.some(q=>q.limb))kept.push(...tri);}
  geometry.setIndex(kept);
  geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  const mesh=new T.SkinnedMesh(geometry,source.material.clone());mesh.add(root);mesh.updateMatrixWorld(true);mesh.bind(new T.Skeleton(bones));mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;
  const surfaces=[],sleeveMaterial=new T.MeshStandardMaterial({color:'#e7e7df',roughness:.95}),skinMaterial=new T.MeshStandardMaterial({color:'#caa68b',roughness:.87});
  const torso=new T.Mesh(new T.LatheGeometry([[.03,.19],[.12,.205],[.28,.218],[.43,.225],[.53,.215],[.58,.15]].map(([y,r])=>new T.Vector2(r,y)),32),sleeveMaterial);torso.name='closed-shirt-underlay';torso.scale.z=.65;torso.position.z=-.10;mesh.add(torso);
  for(const a of arms){const shoulder=new T.Mesh(new T.SphereGeometry(.09,24,16),sleeveMaterial);shoulder.name='closed-deltoid';shoulder.scale.set(.95,.75,.90);shoulder.position.set(a.sign*.225,.54,-.12);mesh.add(shoulder);surfaces.push(shoulder);}
  function surface(name,material){const g=new T.BufferGeometry(),vertices=new Float32Array(9*25*3),uv=new Float32Array(9*25*2),idx=[];for(let row=0;row<9;row++)for(let col=0;col<25;col++){const id=row*25+col;uv[id*2]=col/24;uv[id*2+1]=row/8;if(row<8&&col<24)idx.push(id,id+1,id+25,id+1,id+26,id+25);}g.setAttribute('position',new T.BufferAttribute(vertices,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(idx);const m=new T.Mesh(g,material);m.name=name;m.frustumCulled=false;m.castShadow=m.receiveShadow=true;mesh.add(m);surfaces.push(m);return m;}
  for(const a of arms){a.sleeve=surface('clean-official-sleeve',sleeveMaterial);a.forearm=surface('clean-official-forearm',skinMaterial);}
  function tube(surface,start,end,r0,r1){const axis=end.clone().sub(start).normalize(),u=V(0,0,1);if(Math.abs(axis.dot(u))>.95)u.set(1,0,0);u.addScaledVector(axis,-u.dot(axis)).normalize();const v=axis.clone().cross(u),p=surface.geometry.getAttribute('position');for(let row=0;row<9;row++){const t=row/8,c=start.clone().lerp(end,t),r=T.MathUtils.lerp(r0,r1,t)*(1+Math.sin(Math.PI*t)*.08)*(surface.name.includes('sleeve')?Math.sqrt(Math.min(1,t/.20)):1);for(let col=0;col<25;col++){const a=col/24*Math.PI*2,q=c.clone().addScaledVector(u,Math.cos(a)*r).addScaledVector(v,Math.sin(a)*r);p.setXYZ(row*25+col,q.x,q.y,q.z);}}p.needsUpdate=true;surface.geometry.computeVertexNormals();}
  function setUniform(white=true){sleeveMaterial.color.set(white?'#e7e7df':'#15283f');}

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
      const cuff=e.clone().lerp(w,.09);
      tube(a.sleeve,a.s.clone().addScaledVector(e.clone().sub(a.s).normalize(),-.025),cuff,.083,.063);
      tube(a.forearm,e,w,.047,.032);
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
  return {mesh,sole,arms,update,surfaces:[torso,...surfaces],setUniform};
}
