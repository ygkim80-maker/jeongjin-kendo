import test from 'node:test';
import assert from 'node:assert/strict';
import {Match} from '../src/engine.js';

test('push input remains a boundary shove and does not activate wrist or waist defense',()=>{
  const random=[.75,.05];const m=new Match(()=>random.shift()??.99);m.reset({practice:true});m.ceremony=null;m.aiThink=99;
  m.player.x=4;m.ai.x=5.2;
  m.step(1/120,{push:true});
  assert.notEqual(m.player.state,'guard');assert.equal(m.player.guardHeld,0);
  assert.equal(m.pendingPenalty?.side,'ai');assert.equal(m.pendingPenalty?.reason,'장외');
});
