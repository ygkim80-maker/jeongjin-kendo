import test from 'node:test';import assert from 'node:assert/strict';import {Vector3} from 'three';
import {createAuthoredKendoka} from '../src/v3/authored-kendoka.js';
test('authored free prototype has normalized skinning and finite deformation',()=>{
  const c=createAuthoredKendoka(),weights=c.body.geometry.getAttribute('skinWeight');
  assert.ok(c.skeleton.bones.length>=19);assert.ok(c.body.isSkinnedMesh);
  for(let i=0;i<weights.count;i++)assert.ok(Math.abs(weights.getX(i)+weights.getY(i)-1)<1e-6);
  const foot=c.bones.find(b=>b.name==='rightFoot'),start=foot.getWorldPosition(new Vector3());
  for(const t of [0,.25,.5,.75,1]){
    c.pose(t,'men');
    const hand=side=>c.bones.find(b=>b.name===`${side}Hand`).getWorldPosition(new Vector3());
    assert.ok(Math.abs(hand('left').distanceTo(hand('right'))-.17)<1e-6);
  }
  for(let t=0;t<=1;t+=.05){c.pose(t,'men');assert.ok(foot.getWorldPosition(new Vector3()).distanceTo(start)<1e-7);for(let i=0;i<weights.count;i+=41){const v=new Vector3().fromBufferAttribute(c.body.geometry.getAttribute('position'),i);c.body.applyBoneTransform(i,v);assert.ok(v.toArray().every(Number.isFinite));}}
});
