import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {Group,AnimationClip} from 'three';
import {inspectCharacter,REQUIRED_CLIPS} from '../src/v3/rigged-character.js';

test('V3 foundation preserves V2 rules, keyboard/touch controls and training entry',()=>{
  const normalize=s=>s.replace(/\r\n/g,'\n');
  for(const path of ['src/engine.js','index.html','src/warmup.js']){
    const baseline=execFileSync('git',['show',`v2.1.1:${path}`],{encoding:'utf8'});
    let current=normalize(readFileSync(new URL(`../${path}`,import.meta.url),'utf8'));
    let expected=normalize(baseline);
    if(path==='src/engine.js'){
      const outsideClash=source=>source
        .replace('this.pointWait>0||this.stoppage>0||this.forcedRetreat>0) return false','this.pointWait>0||this.forcedRetreat>0) return false')
        .replace("const counter=(zone==='do'||zone==='gyakuDo')&&","const counter=zone==='do'&&")
        .replace(/^    const wristTarget=zone==='kote'.*\n.*:null;\n/m,'')
        .replace('opponentX:f.opponentX,wristTarget});','opponentX:f.opponentX});')
        .replace('if(!this.practice&&this.stoppage<=0){this.time','if(!this.practice){this.time')
        .replace(/^    if\(isPassingCut\(zone\)\)\{f\.contactX=f\.x;f\.contactGap=this\.distance;\}\n/m,'')
        .replace(/  engageTsuba\([^\n]*\n[\s\S]*?(?=  beginCeremony\()/,'')
        .replace(/^      const closing=.*\n      p\.x\+=closing;a\.x-=closing;\n/m,'')
        .replace(/    \/\/ Judge the exchange together[^\n]*\n[\s\S]*?(?=    for\(const \[f,other,isPlayer\])/,'');
      current=outsideClash(current);
      expected=outsideClash(expected);
    }
    if(path==='index.html')expected=expected.replace('>단체전 · 3인 승부</option>','>단체전</option>');
    assert.equal(current,expected,path);
  }
  // Tournament lifecycle/UI is authorized new work. Compare the complete
  // existing keyboard, touch, joystick and attack-routing blocks verbatim.
  const current=normalize(readFileSync(new URL('../src/main.js',import.meta.url),'utf8'));
  const baseline=normalize(execFileSync('git',['show','v2.1.1:src/main.js'],{encoding:'utf8'}));
  for(const [start,end] of [["const keys=","function syncNames()"],["function action(zone)","function events()"]]){
    assert.equal(current.slice(current.indexOf(start),current.indexOf(end)),baseline.slice(baseline.indexOf(start),baseline.indexOf(end)),`preserved controls: ${start}`);
  }
});
test('unrigged models cannot masquerade as a complete V3 character',()=>{
  const report=inspectCharacter({scene:new Group(),animations:[]});
  assert.equal(report.skinnedMeshes,0);assert.deepEqual(report.missingClips,REQUIRED_CLIPS);
  const withClips=inspectCharacter({scene:new Group(),animations:REQUIRED_CLIPS.map(name=>new AnimationClip(name,1,[]))});
  assert.equal(withClips.skinnedMeshes,0);assert.deepEqual(withClips.missingClips,[]);
});
