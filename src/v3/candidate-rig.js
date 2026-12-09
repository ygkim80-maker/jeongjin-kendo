import {Bone,Skeleton,SkinnedMesh,Uint16BufferAttribute,Float32BufferAttribute,Vector3} from 'three';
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
  const indices=[],weights=[],positions=geometry.getAttribute('position');
  for(let i=0;i<positions.count;i++){
    const h=(positions.getY(i)-min.y)/height;
    const upper=smooth((h-.43)/.13),top=smooth((h-.65)/.12);
    indices.push(0,1,2,0);weights.push(1-upper,upper*(1-top),upper*top,0);
  }
  geometry.setAttribute('skinIndex',new Uint16BufferAttribute(indices,4));
  geometry.setAttribute('skinWeight',new Float32BufferAttribute(weights,4));
  const mesh=new SkinnedMesh(geometry,source.material);mesh.name='candidate-torso-test';
  mesh.position.copy(source.position);mesh.quaternion.copy(source.quaternion);mesh.scale.copy(source.scale);
  mesh.add(pelvis);source.parent.add(mesh);mesh.updateMatrixWorld(true);
  const skeleton=new Skeleton([pelvis,waistBone,chest]);mesh.bind(skeleton);
  mesh.castShadow=true;mesh.receiveShadow=true;source.visible=false;
  function pose(time,active){waistBone.rotation.y=active?Math.sin(time*1.3)*.07:0;chest.rotation.x=active?Math.sin(time*1.3)*.012:0;mesh.updateMatrixWorld(true);skeleton.update();}
  function diagnostics(){
    let maxLowerDisplacement=0,finite=true;
    const p=new Vector3();
    for(let i=0;i<positions.count;i++){
      p.fromBufferAttribute(positions,i);const original=p.clone();mesh.applyBoneTransform(i,p);
      finite=finite&&p.toArray().every(Number.isFinite);
      if(original.y<=waist)maxLowerDisplacement=Math.max(maxLowerDisplacement,p.distanceTo(original));
    }
    return {finite,maxLowerDisplacement,vertices:positions.count,bones:3};
  }
  pose(0,false);return {mesh,pose,diagnostics,waist};
}
