import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {aimKote} from '../src/v3/kote-target.js';
import {attackMotion,preparationTime} from '../src/motion.js';
import {strikeWind} from '../src/engine.js';

test('kote chambers toward the body then retracts immediately after contact',()=>{
  const hand=new Vector3(0,1.19,.38),tip=new Vector3(0,1.64,1.42);
  const wind=strikeWind('kote',true,3);
  const chamber=attackMotion('kote',preparationTime('kote',wind),wind,hand,tip);
  const contact=attackMotion('kote',wind,wind,hand,tip);
  const retract=attackMotion('kote',wind+.025,wind,hand,tip);
  assert.ok(chamber.hand.z<hand.z);
  assert.ok(contact.hand.z>chamber.hand.z);
  assert.ok(retract.hand.z<contact.hand.z);
  const folded=attackMotion('kote',wind+.115,wind,hand,tip);
  const ready=attackMotion('kote',wind+.30,wind,hand,tip);
  assert.ok(folded.hand.z<.22,'both hands must visibly gather close to the chest');
  assert.ok(contact.hand.z-chamber.hand.z>.5);
  assert.ok(ready.hand.distanceTo(hand)<1e-6);
});

test('kote aims at either lateral glove position without changing shinai length',()=>{
  const hand=new Vector3(0,1.42,.70),tip=new Vector3(0,1.32,1.82);
  for(const x of [-.18,.18]){
    const wrist=new Vector3(x,1.6,1.65);
    const aimed=aimKote(hand,tip,wrist,1);
    assert.ok(aimed.clone().sub(hand).normalize().distanceTo(wrist.clone().sub(hand).normalize())<1e-8);
    assert.ok(Math.abs(aimed.distanceTo(hand)-tip.distanceTo(hand))<1e-8);
  }
  assert.ok(aimKote(hand,tip,new Vector3(0,1,-1),1).equals(tip));
});
