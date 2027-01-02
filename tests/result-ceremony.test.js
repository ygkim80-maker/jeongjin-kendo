import test from 'node:test';import assert from 'node:assert/strict';import {Match} from '../src/engine.js';import {victoryFlag} from '../src/result-ceremony.js';
function won({team=false,teamSize=3,last=false,side='player'}={}){const m=new Match(()=>.99);m.reset({team,teamSize});if(last)m.bout=teamSize;m[side].score=2;m[side].points=['men','kote'];m.player.x=.4;m.player.z=-.65;m.ai.x=-.8;m.ai.z=.65;m.pointWait=.001;m.step(.01);return m;}
test('individual winner returns to starting lines, is declared once, then bows and exits before end',()=>{
 for(const side of ['player','ai']){const m=won({side}),time=m.time;let declared=false,announcements=0;const phases=new Set();
 assert.ok(m.resultCeremony);assert.equal(m.finished,false);assert.equal(m.attack('men'),false);
 for(let i=0;i<400&&!m.finished;i++){m.step(.05,{forward:true});if(m.resultCeremony)phases.add(m.resultCeremony.stage);for(const e of m.drain())if(e.type==='victory'){announcements++;declared=true;assert.equal(m.player.x,m.player.home);assert.equal(m.ai.x,m.ai.home);assert.equal(m.player.z,0);assert.equal(m.ai.z,0);}
 if(m.resultCeremony?.stage==='declare'&&m.resultCeremony.stageTime>.25)for(let r=0;r<3;r++)assert.equal(victoryFlag(m.resultCeremony,r),side==='player'?1:-1);
 if(m.resultCeremony&&['retreat','bow','leave'].includes(m.resultCeremony.stage))assert.ok(declared);
 assert.equal(m.time,time);}
 assert.equal(announcements,1);assert.equal(m.winner,side);assert.ok(Math.abs(m.player.x)>7);assert.ok(phases.has('bow')&&phases.has('leave'));
 }
});
test('three and five member bouts announce at the old starting lines before updating roster and exiting',()=>{
 for(const teamSize of [3,5]){const m=won({team:true,teamSize}),events=[];let declared=false;
 while(!m.ceremony){assert.equal(m.finished,false);m.step(.05);for(const e of m.drain()){events.push(e.type);if(e.type==='victory'){declared=true;assert.equal(m.bout,1);assert.equal(m.teamScore.player,0);assert.equal(m.player.x,m.player.home);}}}
 assert.ok(declared);assert.equal(m.bout,2);assert.equal(m.teamScore.player,1);assert.ok(m.ceremony.exit);assert.ok(events.indexOf('victory')<events.indexOf('bout'));assert.equal(m.player.faceTarget,undefined);
 }
});
test('final team bout completes its exit before showing the final result',()=>{
 const m=won({team:true,teamSize:5,last:true});let declared=false;
 for(let i=0;i<400&&!m.finished;i++){m.step(.05);for(const e of m.drain())if(e.type==='victory')declared=true;if(m.finished){assert.ok(declared);assert.ok(Math.abs(m.player.x)>7);}}
 assert.equal(m.finished,true);assert.equal(m.winner,'player');assert.equal(m.teamScore.player,1);
});
test('draw declaration never raises a winner flag',()=>{const m=new Match(()=>.99);m.reset({team:true,teamSize:3});m.time=.001;m.step(.01);for(let i=0;i<100&&!m.ceremony;i++){m.step(.05);if(m.resultCeremony)for(let r=0;r<3;r++)assert.equal(victoryFlag(m.resultCeremony,r),0);}});
