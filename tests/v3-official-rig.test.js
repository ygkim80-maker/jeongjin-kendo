import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BufferGeometry,Float32BufferAttribute,Mesh,MeshStandardMaterial,Vector3,Quaternion} from 'three';
import {createOfficialRig} from '../src/v3/official-rig.js';
test('textured human referee keeps the face and torso stable while either flag arm raises',()=>{
  const b=readFileSync(new URL('../public/models/candidates/mint-official-static.glb',import.meta.url)),n=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+n)),a=j.accessors[0],v=j.bufferViews[a.bufferView],offset=28+n+(v.byteOffset||0);
  const data=new Float32Array(a.count*3);for(let i=0;i<data.length;i++)data[i]=b.readFloatLE(offset+i*4);
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(data,3));const rig=createOfficialRig(new Mesh(g,new MeshStandardMaterial()));
  assert.equal(rig.mesh.skeleton.bones.length,11);
  const weights=rig.mesh.geometry.getAttribute('skinWeight');let forearmSamples=0;
  for(let i=0;i<data.length/3;i++){const point=new Vector3(data[i*3],data[i*3+1],data[i*3+2]),a=rig.arms[1],axis=a.w.clone().sub(a.e),t=point.clone().sub(a.e).dot(axis)/axis.lengthSq(),nearest=a.e.clone().addScaledVector(axis,t);if(t>.3&&t<.65&&point.distanceTo(nearest)<.035){forearmSamples++;assert.ok(weights.getZ(i)>.95,'middle forearm must not blend back toward upper arm');}}
  assert.ok(forearmSamples>0);
  assert.equal(rig.surfaces.length,7);
  const p=new Vector3(),before=new Vector3(),position=rig.mesh.geometry.getAttribute('position');
  for(const side of [0,1])for(const angle of [0,.35,1.2,2.2,Math.PI]){
    const targets=[new Vector3(-.274,.014,.035),new Vector3(.274,.014,.035)],rotations=[new Quaternion(),new Quaternion()];
    rotations[side].setFromAxisAngle(new Vector3(0,0,1),angle);
    targets[side].sub(new Vector3(side?.25:-.25,.509,0)).applyQuaternion(rotations[side]).add(new Vector3(side?.25:-.25,.509,0));
    rig.update(targets,rotations);
    for(const surface of rig.surfaces){const sp=surface.geometry.getAttribute('position');for(let i=0;i<sp.count;i++)assert.ok([sp.getX(i),sp.getY(i),sp.getZ(i)].every(Number.isFinite));assert.ok(surface.geometry.index.count>0);}
    for(const arm of rig.arms){const ring=arm.forearm.geometry.getAttribute('position');for(let i=200;i<225;i++)assert.ok(new Vector3().fromBufferAttribute(ring,i).distanceTo(targets[rig.arms.indexOf(arm)])<.034,'forearm cuff stays at the actual wrist');}
    for(let i=0;i<position.count;i+=3){p.fromBufferAttribute(position,i);before.copy(p);rig.mesh.applyBoneTransform(i,p);assert.ok(p.toArray().every(Number.isFinite));if(before.y>.65||before.y<-.2)assert.ok(p.distanceTo(before)<1e-6,'head and trousers must not follow the flag');if(side===0&&angle===Math.PI&&before.x<-.27&&before.y<.08&&before.y>-.14)assert.ok(p.y>.70,'the hanging forearm and hand must rise together, never leave a stretched sheet below the sleeve');}
  }
  const targets=[new Vector3(-.274,.014,.035),new Vector3(.274,.014,.035)];
  rig.update(targets,[],{phase:Math.PI/2,amount:1,forward:1,side:0});
  const hips=rig.mesh.skeleton.bones.filter(b=>b.parent?.name==='officialRoot').slice(-2);
  assert.ok(hips[0].rotation.x>.1&&hips[1].rotation.x<-.1);
  rig.update(targets,[],{phase:Math.PI/2,amount:1,forward:0,side:1});
  assert.ok(hips[0].rotation.z<-.1&&hips[1].rotation.z>.1);
  rig.update([new Vector3(-.244,-.10,.035),new Vector3(.244,-.10,.035)],[]);
  for(const arm of rig.arms){const elbow=arm.lower.getWorldPosition(new Vector3());assert.ok(Math.abs(elbow.x-arm.s.x)<.04,'lowered elbow must not flare sideways');assert.ok(elbow.z>arm.s.z,'elbows flex forward');assert.ok(Math.abs(elbow.distanceTo(arm.s)-arm.s.distanceTo(arm.e))<.035,'upper arm keeps measured length');}
  rig.update(targets,[]);
  assert.ok(hips.every(b=>b.rotation.x===0&&b.rotation.z===0));
});
