import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {attackMotion,preparationTime} from '../src/motion.js';
import {Match,strikeWind} from '../src/engine.js';
import {attackTravel,strikeFinish} from '../src/footwork.js';
import {solveKendoElbow} from '../src/v3/kendo-arm.js';

test('head cuts ease out of contact without a second wrist bend',()=>{
  const hand=new Vector3(0,1.19,.38),tip=new Vector3(0,1.64,1.42);
  for(const zone of ['men','smallMen'])for(const player of [true,false]){
    const wind=strikeWind(zone,player,3);
    const direction=elapsed=>{
      const pose=attackMotion(zone,elapsed,wind,hand,tip);
      return pose.tip.sub(pose.hand).normalize();
    };
    const contact=direction(wind);
    assert.ok(direction(wind-.0001).distanceTo(contact)<.0001);
    for(const offset of [.01,.04,.075]){
      assert.ok(direction(wind+offset).distanceTo(contact)<.08,zone);
      const contactHand=attackMotion(zone,wind,wind,hand,tip).hand;
      const after=attackMotion(zone,wind+offset,wind,hand,tip).hand;
      assert.ok(after.y<=contactHand.y&&after.y>=hand.y,`${zone}: no second grip drop after contact`);
    }
  }
});

test('overhead cuts raise once, then lower both hands along the central cutting plane without an extra upward loop',()=>{
  const restHand=new Vector3(0,1.19,.38),restTip=new Vector3(0,1.64,1.42);
  for(const zone of ['men','smallMen','kote','hikiMen'])for(const player of [true,false]){
    const wind=strikeWind(zone,player,3),start=preparationTime(zone,wind);
    let previous=Infinity;
    for(let i=0;i<=100;i++){
      const pose=attackMotion(zone,start+(wind-start)*i/100,wind,restHand,restTip);
      assert.ok(pose.hand.y<=previous+1e-8,`${zone}: hands rose again during the downswing`);
      assert.ok(Math.abs(pose.hand.x)<.03,`${zone}: grip leaves the central plane`);
      for(const side of [-1,1]){
        const shoulder=new Vector3(side*.26,.39,.01),wrist=pose.hand.clone().add(new Vector3(0,-.945,0));
        const e=solveKendoElbow(shoulder,wrist);
        assert.ok(e.x>=Math.min(shoulder.x,wrist.x)-1e-8&&e.x<=Math.max(shoulder.x,wrist.x)+1e-8,'elbow must not flare outside the shoulder and wrist');
        assert.ok(e.toArray().every(Number.isFinite));
      }
      previous=pose.hand.y;
    }
  }
});

test('the grip and torso stay committed while the forward run-out starts',()=>{
  const h=new Vector3(0,1.19,.38),tip=new Vector3(0,1.64,1.42);
  for(const zone of ['men','smallMen']){
    const wind=strikeWind(zone,true,3),pose=attackMotion(zone,wind+.08,wind,h,tip);
    assert.ok(pose.hand.z>.69,'hands must still extend forward early in the run-out');
    assert.ok(pose.lean>.10,'torso must retain its driving inclination');
    assert.ok(Math.abs(pose.hand.x)<.03,'extension must not reintroduce a sideways arm loop');
  }
});

test('compact wrist and counter cuts return the grip to guard while head cuts still drive forward',()=>{
  const hand=new Vector3(0,1.19,.38),tip=new Vector3(0,1.64,1.42);
  for(const [zone,counter] of [['kote',false],['do',true]]){
    const wind=strikeWind(zone,true,3);
    const contact=attackMotion(zone,wind,wind,hand,tip,counter);
    const recovery=attackMotion(zone,wind+.10,wind,hand,tip,counter);
    const guard=attackMotion(zone,wind+.17,wind,hand,tip,counter);
    assert.ok(recovery.hand.distanceTo(hand)<contact.hand.distanceTo(hand));
    assert.ok(guard.hand.distanceTo(hand)<.02);
    assert.ok(Math.abs(guard.tip.distanceTo(guard.hand)-1.13)<1e-8);
  }
});
test('head cuts advance during the downswing without a second grip extension at contact',()=>{
  const hand=new Vector3(0,1.19,.38),tip=new Vector3(0,1.64,1.42);
  for(const zone of ['men','smallMen']){
    const wind=strikeWind(zone,true,3),prep=preparationTime(zone,wind);
    const travel=t=>attackTravel(t,wind,zone);
    assert.ok(travel(wind-.01)>travel(prep));
    const entry=travel(wind)-travel(wind-.001);
    const exit=strikeFinish(wind+.001,wind,1.25,zone).forward;
    assert.ok(entry>.002&&Math.abs(entry-exit)<.0003);
    const contact=attackMotion(zone,wind,wind,hand,tip).hand;
    const settling=attackMotion(zone,wind+.115,wind,hand,tip).hand;
    assert.ok(settling.distanceTo(hand)<contact.distanceTo(hand));
    const before=attackMotion(zone,wind-.0001,wind,hand,tip).hand;
    const after=attackMotion(zone,wind+.0001,wind,hand,tip).hand;
    assert.ok(Math.abs((contact.z-before.z)-(after.z-contact.z))<.00002);
    for(const offset of [.02,.075,.12,.18]){
      const recovery=attackMotion(zone,wind+offset,wind,hand,tip).hand;
      assert.ok(recovery.z<=contact.z+.025);
    }
  }
});
test('a received head strike enables either waist direction without reversing ordinary waist cuts',()=>{
  const hand=new Vector3(0,1.19,.38),tip=new Vector3(0,1.64,1.42);
  for(const [zone,side] of [['do',-1],['gyakuDo',1]]){
    const match=new Match(()=>.99);
    match.player.state='guard';
    match.ai.state='attack';
    match.ai.zone='men';
    assert.ok(match.attack(zone));
    assert.equal(match.player.counter,true);
    const wind=strikeWind(zone,true,match.level);
    for(const counter of [false,true]){
      const pose=attackMotion(zone,wind,wind,hand,tip,counter);
      assert.equal(Math.sign(pose.hand.x),side);
    }
  }
});
test('wrist follow-through clears to the side without running past the opponent',()=>{
  const wind=strikeWind('kote',true,3);
  assert.deepEqual(strikeFinish(wind,wind,1.7,'kote'),{forward:0,lateral:0});
  const finish=strikeFinish(wind+.8,wind,1.7,'kote');
  assert.ok(finish.forward<.2&&finish.lateral>.4);
});
