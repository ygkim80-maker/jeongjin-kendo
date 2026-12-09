import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {Group,AnimationClip} from 'three';
import {inspectCharacter,REQUIRED_CLIPS} from '../src/v3/rigged-character.js';

test('V3 foundation preserves V2 rules, keyboard/touch controls and training entry',()=>{
  const normalize=s=>s.replace(/\r\n/g,'\n');
  for(const path of ['src/engine.js','src/main.js','index.html','src/warmup.js']){
    const baseline=execFileSync('git',['show',`v2.1.1:${path}`],{encoding:'utf8'});
    assert.equal(normalize(readFileSync(new URL(`../${path}`,import.meta.url),'utf8')),normalize(baseline),path);
  }
});
test('unrigged models cannot masquerade as a complete V3 character',()=>{
  const report=inspectCharacter({scene:new Group(),animations:[]});
  assert.equal(report.skinnedMeshes,0);assert.deepEqual(report.missingClips,REQUIRED_CLIPS);
  const withClips=inspectCharacter({scene:new Group(),animations:REQUIRED_CLIPS.map(name=>new AnimationClip(name,1,[]))});
  assert.equal(withClips.skinnedMeshes,0);assert.deepEqual(withClips.missingClips,[]);
});
