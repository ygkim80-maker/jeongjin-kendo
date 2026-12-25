import test from 'node:test';
import assert from 'node:assert/strict';
import {replayActors} from '../src/v3/replay-pose.js';
import {attackTravel} from '../src/footwork.js';
import {strikeWind} from '../src/engine.js';

test('last-point replay reconstructs its contact from the recorded exchange, never the live fighters stale contact',()=>{
  const p={x:3,state:'idle',contactX:99,contactGap:77},a={x:5,state:'hit',contactX:-99,contactGap:88};
  for(const player of [true,false]){
    const point={player,zone:'men',startX:player?-1.2:1.2,opponentX:player?1.2:-1.2};
    const wind=strikeWind('men',player,3);
    assert.equal(replayActors(point,p,a,3,wind-.01).actor.contactX,null);
    const {actor,defender}=replayActors(point,p,a,3,wind+.1);
    const contact=point.startX+(player?1:-1)*attackTravel(wind,wind,'men');
    assert.equal(actor.contactX,contact);assert.equal(actor.contactGap,Math.abs(point.opponentX-contact));
    assert.equal(defender.x,point.opponentX);assert.equal(defender.state,'idle');
  }
  assert.equal(p.contactX,99,'replay must not mutate the live match');
});

test('wrist replay preserves the opponent lifting into a head cut',()=>{
  const player={x:-1.2},ai={x:1.2};
  const point={player:true,zone:'kote',startX:-1.2,opponentX:1.2,wristTarget:{zone:'men',elapsed:.15,x:1.04}};
  const wind=strikeWind('kote',true,3);
  const contact=replayActors(point,player,ai,3,wind);
  assert.equal(contact.defender.state,'attack');
  assert.equal(contact.defender.zone,'men');
  assert.ok(Math.abs(contact.defender.elapsed-.15)<1e-9);
  assert.equal(contact.defender.x,1.04);
  assert.equal(replayActors(point,player,ai,3,wind+.01).defender.state,'hit');
  assert.equal(ai.x,1.2);
});
