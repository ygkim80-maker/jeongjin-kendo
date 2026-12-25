import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {solveArm} from '../src/v3/arm-ik.js';
test('two-bone arm preserves segment lengths and reaches the wrist target',()=>{
  for(const sign of [-1,1]){
    const s=new Vector3(sign*.26,.39,.01),e=new Vector3(sign*.29,.13,.16),w=new Vector3(sign*.065,.055,.30);
    for(const rise of [0,.02,.05,.085]){
      const target=w.clone().add(new Vector3(0,rise,-rise*.17));
      const r=solveArm(s,e,w,target);
      const actualElbow=e.clone().sub(s).applyQuaternion(r.upperRotation).add(s);
      const actualHand=w.clone().sub(e).applyQuaternion(r.lowerRotation).applyQuaternion(r.upperRotation).add(actualElbow);
      assert.ok(actualHand.distanceTo(target)<1e-6);
      assert.ok(Math.abs(actualElbow.distanceTo(s)-e.distanceTo(s))<1e-6);
      assert.ok(Math.abs(actualHand.distanceTo(actualElbow)-w.distanceTo(e))<1e-6);
    }
    const far=solveArm(s,e,w,new Vector3(0,10,0));
    assert.ok(far.reached.distanceTo(s)<=e.distanceTo(s)+w.distanceTo(e));
  }
});
