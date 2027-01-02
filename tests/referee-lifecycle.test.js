import test from 'node:test';
import assert from 'node:assert/strict';
import {Match} from '../src/engine.js';

test('individual ties call shobu and continue until the next point, while a lead ends regulation',()=>{
  for(const score of [0,1]){
    const m=new Match(()=>.01);m.player.score=m.ai.score=score;m.time=.001;m.step(.01);
    assert.equal(m.finished,false);assert.equal(m.extension,true);assert.equal(m.winTarget,score+1);
    assert.ok(m.drain().some(e=>e.type==='restart'&&e.call==='승부'&&e.extension));
    m.player.score++;m.pointWait=.001;m.step(.01);assert.ok(m.resultCeremony);for(let i=0;i<200&&!m.finished;i++)m.step(.1);assert.equal(m.finished,true);assert.equal(m.winner,'player');
  }
  const m=new Match();m.player.score=1;m.time=.001;m.step(.01);assert.ok(m.resultCeremony);for(let i=0;i<200&&!m.finished;i++)m.step(.1);assert.equal(m.finished,true);
});
test('equipment and welfare inspection freezes time, movement and scoring until explicit completion',()=>{
  for(const reason of ['죽도 점검','도복·호구 점검','쓰러짐·선수 상태 확인']){
    const m=new Match();m.player.x=-1;m.ai.x=1;
    assert.equal(m.requestInspection(reason),true);const before=m.time;
    for(let i=0;i<60;i++)m.step(.1,{forward:true,menGuard:true});
    assert.equal(m.time,before);assert.equal(m.player.x,-1);assert.equal(m.ai.x,1);
    assert.equal(m.attack('men'),false);assert.equal(m.engageTsuba(3),false);
    assert.equal(m.player.score,0);assert.equal(m.player.warnings,0);
    assert.ok(m.drain().some(e=>e.type==='stoppage'&&e.reason===reason&&e.inspection));
    assert.equal(m.completeInspection(),true);assert.ok(m.drain().some(e=>e.type==='ready'&&e.call==='시작'));
    m.step(.1);assert.ok(m.time<before);
  }
});
