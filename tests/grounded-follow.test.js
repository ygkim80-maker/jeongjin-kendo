import test from 'node:test';
import assert from 'node:assert/strict';
import {followStep,attackWeight,limitFootReach} from '../src/footwork.js';

test('planted feet cannot trail outside the pelvis reach during a passing cut',()=>{
  for(const hipX of [-.14,.14])for(const x of [-4,0,4])for(const z of [-4,0,4]){
    const p=limitFootReach({x,y:-1,z},hipX);
    assert.ok(Math.hypot(p.x-hipX,p.z)<=.42000001);
    assert.equal(p.y,-1);
  }
});

test('entry has a brief men rise, a grounded contact and a bounded landing compression',()=>{
  for(const zone of ['men','smallMen','kote','do','gyakuDo','hikiDo','tsuki']){
    assert.ok(Math.abs(attackWeight(.3,.3,zone))<1e-8);
    assert.ok(attackWeight(.38,.3,zone)<0);
    assert.ok(Math.abs(attackWeight(.6,.3,zone))<1e-8);
  }
  assert.ok(attackWeight(.23,.3,'men')>attackWeight(.23,.3,'kote'));
});

test('follow-through takes deliberate low-clearance steps instead of rapid hopping',()=>{
  for(let t=0;t<1;t+=1/120){
    const p=followStep(t,.0);
    assert.ok(p.lift>=0&&p.lift<=.018);
    assert.ok(p.blend>=0&&p.blend<=1);
    assert.equal(p.swing,p.phase%2);
  }
  assert.equal(followStep(.23,0).phase,0);
  assert.equal(followStep(.25,0).phase,1);
  assert.equal(followStep(0,0).lift,0);
  assert.equal(followStep(.48,0).lift,0);
});
