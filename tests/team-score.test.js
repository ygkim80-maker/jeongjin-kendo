import test from 'node:test';
import assert from 'node:assert/strict';
import {Match} from '../src/engine.js';
import {teamPointTotal,teamResultText,scoreRecords} from '../src/team-score.js';
import {characterIdentity} from '../src/v3/character-identities.js';
test('team totals include live bout once and retain completed totals',()=>{
 const m=new Match();m.reset({team:true,teamSize:5});m.teamScore.player=3;m.teamPoints.player=6;m.player.score=2;
 assert.equal(teamResultText(m,'player'),'3 (8)');m.teamPoints.player=8;m.finished=true;assert.equal(teamPointTotal(m,'player'),8);
});
test('two warnings award an opponent penalty point recorded as bieup and circle only the first scorer',()=>{
 const m=new Match();m.reset();m.issuePenalty('player','장외');assert.equal(m.player.warnings,1);assert.equal(m.ai.score,0);
 m.issuePenalty('player','장외');assert.equal(m.player.warnings,0);assert.equal(m.ai.score,1);assert.equal(m.player.score,0);
 assert.deepEqual(scoreRecords(m.ai.points,m.pointSequence,'ai'),[{zone:'penalty',symbol:'ㅂ',first:true}]);
 assert.equal(scoreRecords(['men'],m.pointSequence,'player')[0].first,false);
});
test('roster identities vary in build and remain stable across substitutions',()=>{
 const cast=Array.from({length:5},(_,i)=>characterIdentity(-1,i));assert.equal(new Set(cast.map(p=>p.height)).size,5);
 assert.deepEqual(characterIdentity(-1,3),cast[3]);assert.notEqual(characterIdentity(1,3).id,cast[3].id);
});
