import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Vector3} from 'three';
import {buildHumanReferees} from '../src/v3/referees.js';
test('remodel referees have connected slim sleeves and independently raised vertical flag poles',()=>{
  const scene=new Scene(),flags=buildHumanReferees(scene);assert.equal(flags.length,3);
  assert.deepEqual(scene.children.map(o=>o.name),Array(3).fill('remodel-referee'));
  for(const pair of flags){assert.notEqual(pair.red,pair.white);for(const arm of Object.values(pair)){
    assert.ok(arm.getObjectByName('referee-sleeve-head'));
    assert.ok(Math.abs(arm.position.x)<.18);
    for(const angle of [0,Math.PI/2,Math.PI]){arm.rotation.z=angle;scene.updateMatrixWorld(true);assert.ok(arm.getWorldPosition(new Vector3()).toArray().every(Number.isFinite));}
  }}
  assert.notEqual(scene.children[0].scale.y,scene.children[2].scale.y);
});
