import test from 'node:test';
import assert from 'node:assert/strict';
import {Tournament,COUNTRIES,teamOrder} from '../src/competition.js';
import {Match} from '../src/engine.js';

test('three and five member teams keep their exact bout order and roster size',()=>{
  assert.deepEqual(teamOrder(3),['선봉','중견','주장']);assert.deepEqual(teamOrder(5),['선봉','2위','중견','부장','주장']);
  for(const size of [3,5]){const m=new Match(()=>.99);m.reset({team:true,teamSize:size});for(let i=0;i<size;i++){assert.equal(m.bout,i+1);m.completeTeamBout('player');}assert.equal(m.teamResults.length,size);assert.equal(m.finished,true);assert.equal(m.winner,'player');}
});

test('each selected nation can win quarterfinal, semifinal and final without duplicate entrants or a premature champion',()=>{
  for(const player of COUNTRIES){const t=new Tournament(player.id,{random:()=>.99});const played=[];
    assert.equal(new Set(t.rounds[0].flatMap(m=>[m.a.id,m.b.id])).size,8);
    for(let round=0;round<3;round++){assert.equal(t.round,round);assert.ok(t.current);assert.notEqual(t.opponent.id,player.id);played.push(t.opponent.id);const result=t.record('player',[2,0]);if(round<2)assert.equal(result.next,true);}
    assert.equal(new Set(played).size,3);assert.equal(t.champion.id,player.id);assert.deepEqual(t.rounds.map(r=>r.length),[4,2,1]);
    assert.throws(()=>t.record('player',[2,0]));
  }
});

test('a draw waits for a replay, while elimination completes the other nations bracket with explicitly automatic results',()=>{
  const t=new Tournament('KOR',{random:()=>.99}),opponent=t.opponent.id;
  assert.equal(t.record('draw',[0,0]).draw,true);assert.equal(t.round,0);assert.equal(t.current.winner,null);
  const result=t.record('ai',[0,2]);assert.equal(result.eliminated,true);assert.notEqual(t.champion.id,'KOR');assert.equal(t.current.winner.id,opponent);
  assert.equal(t.rounds[1].every(m=>m.automatic),true);assert.equal(t.rounds[2][0].automatic,true);
});
