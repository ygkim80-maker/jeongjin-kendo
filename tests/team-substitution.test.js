import test from 'node:test';
import assert from 'node:assert/strict';
import {TeamSubstitution} from '../src/v3/team-substitution.js';
import {Match} from '../src/engine.js';

const actor=name=>({name,root:{visible:true}});
test('outgoing actors leave while distinct replacements enter continuously',()=>{
  const old=[actor('old blue'),actor('old white')],next=[actor('next blue'),actor('next white')];
  const substitution=new TeamSubstitution(old,next),ceremony={exit:[{},{}],elapsed:-1};
  const waiting=substitution.advance(ceremony,1/60);
  assert.equal(waiting.started,true);assert.equal(waiting.extras[0].actor,next[0]);
  assert.ok(waiting.extras[0].state.z<0,'waiting competitors stay on the far side, rather than closer to the camera');
  assert.equal(substitution.active[0],old[0]);
  ceremony.elapsed=-.001;const approached=substitution.advance(ceremony,1/60);
  ceremony.elapsed=0;
  const entering=substitution.advance(ceremony,1/60);
  assert.equal(entering.switched,true);assert.equal(substitution.active[0],next[0]);
  assert.equal(entering.extras[0].actor,old[0]);
  const pose=substitution.entryState({x:-5.35,z:0},0,ceremony);
  assert.ok(Math.abs(pose.x-approached.extras[0].state.x)<1e-9);
  assert.ok(Math.abs(pose.z-approached.extras[0].state.z)<1e-9);
  assert.equal(old[0].root.visible,true);assert.equal(next[0].root.visible,true);
  for(let i=0;i<190;i++)substitution.advance(ceremony,1/60);
  assert.equal(old[0].root.visible,false);assert.equal(next[0].root.visible,true);
  assert.equal(substitution.active[0],next[0]);
});
test('team name handoff occurs once after outgoing actors have left the court',()=>{
  for(const size of [3,5]){
    const m=new Match(()=>.99);m.reset({team:true,teamSize:size});
    m.completeTeamBout('player');m.resetExchange();m.drain();
    let enters=0;
    while(m.ceremony?.elapsed<0){m.step(1/120);for(const e of m.drain())if(e.type==='team_enter')enters++;}
    assert.equal(enters,1);assert.equal(m.player.x,-5.35);assert.equal(m.ai.x,5.35);
    assert.equal(m.player.state,'entry');assert.equal(m.time,m.roundTime);
  }
});
test('restarting during substitution hides waiting actors',()=>{
  const old=[actor('old'),actor('old2')],next=[actor('next'),actor('next2')];
  const s=new TeamSubstitution(old,next);s.advance({exit:[{},{}],elapsed:-1},.01);s.reset();
  assert.equal(next[0].root.visible,false);assert.equal(old[0].root.visible,true);assert.equal(s.change,null);
});

test('initial entry and bow keep the left-hand carry until drawing the shinai',()=>{
 const s=new TeamSubstitution([actor('a'),actor('b')],[actor('c'),actor('d')]);
 for(const elapsed of [.2,1.2,2]){const p=s.entryState({x:-5,z:0},0,{elapsed});assert.equal(p.teamWaiting,true);assert.equal(p.teamWaitingWeight,1);}
 const draw=s.entryState({x:-2.65,z:0},0,{elapsed:2.8});assert.ok(draw.teamWaitingWeight>0&&draw.teamWaitingWeight<1);
 assert.equal(s.entryState({x:-2.65,z:0},0,null).teamWaiting,undefined);
});

test('outgoing actors keep facing ahead instead of turning back after passing the teammate',()=>{
 const s=new TeamSubstitution([actor('a'),actor('b')],[actor('c'),actor('d')]),c={exit:[{},{}],elapsed:-.1};s.advance(c,0);c.elapsed=0;
 const headings=[null,null];
 for(let n=0;n<179;n++)for(const {state:p,isPlayer} of s.advance(c,1/60).extras){
  const dx=p.faceTarget.x-p.x,dz=p.faceTarget.z-p.z,index=isPlayer?0:1;
  assert.ok(dx*p.velocity+dz*p.depthVelocity>0,'exit target must remain ahead of travel');
  const angle=Math.atan2(dx,dz);if(headings[index]!==null)assert.ok(Math.abs(angle-headings[index])<1e-6,'no second turn during exit');headings[index]=angle;
 }
});
