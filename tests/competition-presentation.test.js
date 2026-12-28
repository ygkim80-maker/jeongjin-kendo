import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Match} from '../src/engine.js';
import {attackMotion} from '../src/motion.js';
import {flagDecision,observationTarget,spectatorReaction} from '../src/v3/competition-presentation.js';

test('point flags respond in sequence, agree on side and lower on restart',()=>{
  assert.deepEqual([0,1,2].map(i=>flagDecision(2.21,i,false)),[0,0,1]);
  assert.deepEqual([0,1,2].map(i=>flagDecision(2,i,true)),[-1,-1,-1]);
  assert.deepEqual([0,1,2].map(i=>flagDecision(0,i,true)),[0,0,0]);
});
test('official stations keep their side of the court and return home for ceremony',()=>{
  const homes=[{x:-3.65,z:-1.9},{x:3.65,z:-1.9},{x:0,z:3.15}];
  for(let i=0;i<3;i++)for(const x of [-5,0,5])for(const z of [-3,3]){
    const target=observationTarget(homes[i],i,x,z,4);
    assert.equal(Math.sign(target.z),Math.sign(homes[i].z));
    assert.ok(Math.abs(target.x)<=5.6);
    assert.deepEqual(observationTarget(homes[i],i,x,z,4,true),homes[i]);
  }
  assert.equal(spectatorReaction(.2,6),0);
  assert.ok(spectatorReaction(.8,0)>0);
  assert.equal(spectatorReaction(3,0),0);
});
test('three and five member matches pause the clock through outgoing and incoming ceremony',()=>{
  for(const teamSize of [3,5]){
    const m=new Match(()=>.99);m.reset({team:true,teamSize});
    m.player.x=-1.3;m.ai.x=.8;m.player.z=.7;
    m.completeTeamBout('player');m.resetExchange();
    assert.equal(m.bout,2);assert.ok(m.ceremony);assert.equal(m.player.x,-1.3);
    const time=m.time;
    for(let i=0;i<1800&&m.ceremony;i++){m.step(1/120,{});assert.equal(m.time,time);}
    assert.equal(m.ceremony,null);assert.equal(m.time,time);
    assert.equal(m.player.state,'idle');assert.equal(m.ai.state,'idle');
    assert.equal(m.teamScore.player,1);
  }
});
test('kaeshi waist keeps a rigid blade while torso turns and lowers on contact',()=>{
  const hand=new Vector3(0,1.19,.38),tip=new Vector3(0,1.64,1.42);
  for(const zone of ['do','gyakuDo']){
    for(let t=0;t<.55;t+=.005){
      const p=attackMotion(zone,t,.25,hand,tip,true);
      assert.ok(Math.abs(p.hand.distanceTo(p.tip)-1.13)<1e-9);
      assert.ok(Number.isFinite(p.twist));
    }
    const p=attackMotion(zone,.25,.25,hand,tip,true);
    assert.ok(p.sink<-.07);assert.ok(Math.abs(p.twist)>.5);
  }
});
