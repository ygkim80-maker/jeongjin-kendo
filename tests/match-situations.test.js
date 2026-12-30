import test from 'node:test';
import assert from 'node:assert/strict';
import {Match} from '../src/engine.js';

test('the match clock and attacks wait for a penalty stoppage to finish',()=>{
  const match=new Match();
  match.time=.05;
  match.issuePenalty('ai','장외');
  assert.equal(match.attack('men'),false);
  match.step(.1);
  assert.equal(match.time,.05);
  assert.equal(match.finished,false);
  for(let i=0;i<11;i++)match.step(.1);
  assert.ok(match.drain().some(event=>event.type==='resume'));
  match.step(.1);
  assert.equal(match.finished,false);assert.equal(match.extension,true);
});

test('a blocked or evaded cut does not open the passing lane',()=>{
  for(const evaded of [false,true]){
    const match=new Match();
    match.player.x=-1;
    match.ai.x=1;
    match.player.startDistance=2;
    match.ai.state=evaded?'idle':'guard';
    if(evaded)match.aiEvade=1;
    match.resolve(match.player,match.ai,true);
    assert.ok(match.drain().some(event=>event.type===(evaded?'evaded':'block')));
    assert.equal(match.player.contactX,undefined);
  }
});
