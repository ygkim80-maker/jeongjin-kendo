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
    let current=normalize(readFileSync(new URL(`../${path}`,import.meta.url),'utf8'));
    // Dec 14 user-authorized UI correction only: independent push indicator
    // and touch button. Reverse these exact edits; all rule/input code is
    // still compared with the preserved baseline, including Digit1 and F1.
    if(path==='src/main.js'){
      current=current.replace("const pushButton=document.createElement('button');pushButton.dataset.hold='push';pushButton.innerHTML='몸받음 <kbd>1</kbd>';pushButton.title='상대가 경계선 가까이에 있고 서로 붙었을 때 밀어내기';document.querySelector('.defense-controls').append(pushButton);\n",'');
      current=current.replace("b.classList.toggle('active',!!inp[b.dataset.hold])","b.classList.toggle('active',!!inp[b.dataset.hold]||(b.dataset.hold==='guard'&&!!inp.push))");
    }
    assert.equal(current,normalize(baseline),path);
  }
});
test('unrigged models cannot masquerade as a complete V3 character',()=>{
  const report=inspectCharacter({scene:new Group(),animations:[]});
  assert.equal(report.skinnedMeshes,0);assert.deepEqual(report.missingClips,REQUIRED_CLIPS);
  const withClips=inspectCharacter({scene:new Group(),animations:REQUIRED_CLIPS.map(name=>new AnimationClip(name,1,[]))});
  assert.equal(withClips.skinnedMeshes,0);assert.deepEqual(withClips.missingClips,[]);
});
