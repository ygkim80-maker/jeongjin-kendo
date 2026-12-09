import test from 'node:test';
import assert from 'node:assert/strict';
import {sampleMen,MEN_DURATION} from '../src/v3/men-sequence.js';
test('men plants front foot before rear recovery, stays low and returns to rest',()=>{
  assert.equal(sampleMen(.5).right,0);
  assert.equal(sampleMen(.8).left,0);
  assert.ok(sampleMen(1).right>sampleMen(1).left);
  assert.equal(sampleMen(1.3).right,sampleMen(1.3).left);
  for(let t=0;t<MEN_DURATION;t+=.01){const m=sampleMen(t);assert.ok(m.rightLift<=.018);assert.ok(m.leftLift<=.008);assert.ok(m.body>=0);}
  const end=sampleMen(MEN_DURATION);for(const key of ['lift','body','right','left'])assert.equal(end[key],0);
});
