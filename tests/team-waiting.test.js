import test from 'node:test';import assert from 'node:assert/strict';
import {waitingRoster,handoffPose,exitPresentation,incomingWaitingState,SIDE_WAITING_X,WAITING_HAND,WAITING_BLADE,CARRY_ARM,GREETING_ARM} from '../src/v3/team-waiting.js';
test('three rear waiting places remain populated for three and five member teams',()=>{
 for(const teamSize of [3,5])for(let bout=1;bout<=teamSize;bout++){
 const p=waitingRoster({team:true,teamSize,bout});assert.equal(p.rear.length,3);assert.equal(new Set(p.rear).size,3);assert.ok(!p.rear.includes(bout-1));assert.ok(!p.rear.includes(p.next));
 }
});
test('outgoing competitors bow inside the line before crossing to the glove greeting',()=>{
 for(const i of [0,1]){const c={exitDuration:3,exit:[{x:-1,z:.5},{x:1,z:-.2}]},sign=i?-1:1;
 let bowed=false,greeted=false,last=null;
 for(let e=-3.65;e<0;e+=.01){c.elapsed=e;const p=exitPresentation({},i,c);
 if(p.state==='bow'){bowed=true;assert.equal(Math.abs(p.x),5.35);assert.equal(p.z,0);}
 if(p.teamGreeting>0){assert.ok(bowed);assert.ok(Math.abs(p.x)>6.5);greeted=true;}
 if(last)assert.ok(Math.hypot(p.x-last.x,p.z-last.z)<.12);last=p;
 }assert.ok(bowed&&greeted);}
});
test('glove greeting is bounded and both athletes target the same outside point',()=>{
 const a=handoffPose(0,-.12),b=handoffPose(0,-.12,true);assert.deepEqual(a.greetingTarget,b.greetingTarget);assert.ok(a.teamGreeting>0&&a.teamGreeting<=1);assert.equal(handoffPose(0,0).teamGreeting,0);assert.ok(Math.abs(a.greetingTarget.x)>6.6);
});

test('sideline players wait near the arena ends and approach the outside greeting continuously',()=>{
 const c={exitDuration:3,elapsed:-3.65};let last=null;
 for(let e=-3.65;e<0;e+=.01){c.elapsed=e;const p=incomingWaitingState(0,c);if(last)assert.ok(Math.hypot(p.x-last.x,p.z-last.z)<.03);last=p;}
 c.elapsed=-3.65;assert.equal(incomingWaitingState(0,c).x,-SIDE_WAITING_X);assert.ok(SIDE_WAITING_X>9);
 c.elapsed=-.25;assert.equal(incomingWaitingState(0,c).x,-7.6);assert.ok(Math.abs(incomingWaitingState(0,c).z+.35)<1e-9);
});

test('retreat carries shinai beside waist above the floor and keeps facing the opponent',()=>{
 const tipHeight=1.0+WAITING_HAND[1]+WAITING_BLADE[1]*1.13;
 assert.ok(tipHeight>.85);assert.ok(Math.abs(WAITING_BLADE[1])<.05);assert.ok(WAITING_BLADE[2]<-.95);
 const c={exitDuration:3,elapsed:-2,exit:[{x:-1,z:.2},{x:1,z:-.2}]};const p=exitPresentation({},0,c);assert.ok(p.velocity<0);assert.ok(p.faceTarget.x>p.x);
});

test('anatomical left carries the shinai and the opposite arm greets',()=>{assert.ok(WAITING_HAND[0]>0);assert.equal(CARRY_ARM,1);assert.equal(GREETING_ARM,0);});

test('teammates keep torso clearance while both right gloves share the greeting target',()=>{
 const outgoing=handoffPose(0,-.12),incoming=handoffPose(0,-.12,true);
 assert.ok(Math.hypot(outgoing.faceTarget.x-incoming.faceTarget.x,outgoing.faceTarget.z-incoming.faceTarget.z)>1.0);
 assert.deepEqual(outgoing.greetingTarget,incoming.greetingTarget);
});
