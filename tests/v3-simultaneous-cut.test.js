import test from 'node:test';
import assert from 'node:assert/strict';
import {Match,strikeWind} from '../src/engine.js';

test('close simultaneous forward cuts enter tsuba without a score or a passing lane',()=>{
  for(const gap of [1.95,3]){
    const match=new Match(()=>0);
    match.player.x=-gap/2;
    match.ai.x=gap/2;
    for(const [fighter,player] of [[match.player,true],[match.ai,false]]){
      Object.assign(fighter,{state:'attack',zone:'men',elapsed:strikeWind('men',player,match.level)-.005,startDistance:gap,startX:fighter.x});
    }
    match.step(.01);
    assert.equal(match.tsubaFight,gap<2);
    if(gap<2){
      for(const fighter of [match.player,match.ai]){
        assert.equal(fighter.state,'clinch');
        assert.equal(fighter.contactX,null);
        assert.equal(fighter.score,0);
      }
      assert.ok(match.distance>=1.18&&match.distance<=gap);
      for(let i=0;i<20;i++)match.step(.01);
      assert.ok(match.distance<1.22,'both fighters close into tsuba');
      assert.equal(match.drain().some(event=>event.type==='point'),false);
    }
  }
});
