import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {strikeFinish} from '../src/footwork.js';
import {Match} from '../src/engine.js';
import * as T from 'three';
import {Dojo} from '../src/scene.js';

test('v1.2 referee design is preserved outside the repaired sleeve joins',()=>{
  const extract=s=>s.slice(s.indexOf('  buildReferees(){'),s.indexOf('  setNames(')).replace(/\r/g,'').replace(/      tailorReferee\(root,shirt,shirtShade,trousers\);\n/,'').replace(/        const arm=new T.Group\(\);[\s\S]*?        ellipsoid\(arm,.052/, '        ellipsoid(arm,.052');
  const baseline=execFileSync('git',['show','174009a:src/scene.js'],{encoding:'utf8'});
  assert.equal(extract(readFileSync(new URL('../src/scene.js',import.meta.url),'utf8')),extract(baseline));
});
test('all six referee sleeve heads overlap the torso at the shoulder pivot',()=>{
  const dojo={scene:new T.Scene()};Dojo.prototype.buildReferees.call(dojo);
  assert.equal(dojo.referees.length,3);
  for(const flags of dojo.referees)for(const arm of Object.values(flags)){
    const head=arm.getObjectByName('referee-sleeve-head');assert.ok(head);
    // At the sleeve centre the shirt radius is at least .199, z-radius .151.
    // The inward half of the closed sleeve head therefore lies inside shirt.
    assert.ok(Math.abs(arm.position.x)-.077<.199);
    assert.ok(head.scale.z*.077>.08);
    assert.equal(head.parent,arm);
  }
});
test('live-game finish contacts first and advances along a smooth shoulder-clearing diagonal',()=>{
  for(const gap of [1.58,1.8,2.52]){
    assert.deepEqual(strikeFinish(.24,.24,gap),{forward:0,lateral:0});
    for(let e=.24;e<1.1;e+=.005){
      const p=strikeFinish(e,.24,gap);
      // Keep the torso/feet clear while allowing loose hakama fabric to brush.
      assert.ok(Math.hypot(gap-p.forward,p.lateral)>.80);
      if(p.forward>=gap)assert.ok(p.lateral>.80);
    }
    const early=strikeFinish(.29,.24,gap);assert.ok(early.forward>0&&early.lateral>0,'both axes start immediately after contact');
    assert.ok(early.forward>(gap+.62)*.05,'contact must carry immediate forward momentum, not a second slow start');
    const ratio=early.lateral/early.forward;
    for(let e=.30;e<1.03;e+=.01){const p=strikeFinish(e,.24,gap);assert.ok(Math.abs(p.lateral/p.forward-ratio)<1e-8,'lateral travel must never finish before forward travel and form a corner');}
  }
});
test('a reachable non-scoring cut recovers without entering the passing lane',()=>{
  const m=new Match(()=>.99);m.reset({practice:true});m.player.x=-1;m.ai.x=1.5;
  assert.equal(m.attack('men'),true);
  for(let i=0;i<240;i++)m.step(1/120);
  assert.equal(m.player.score,0);assert.equal(m.player.contactX,null);assert.equal(m.player.state,'idle');assert.ok(m.clock>1.9);
});
