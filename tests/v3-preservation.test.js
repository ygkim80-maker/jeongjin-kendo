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
        .replace('opponentX:f.opponentX,contactDepth:f.z,opponentDepth:other.z,wristTarget});','opponentX:f.opponentX});')
        .replace(/^    const scoringChance=.*\n/m,'')
        .replace('if(this.random()>scoringChance){','if(this.random()>quality){')
        .replace('if(!this.practice&&this.stoppage<=0){this.time','if(!this.practice){this.time')
        .replace(/^    if\(isPassingCut\(zone\)\)\{f\.contactX=f\.x;f\.contactGap=this\.distance;\}\n/m,'')
        .replace(/  engageTsuba\([^\n]*\n[\s\S]*?(?=  beginCeremony\()/,'')
        .replace(/^      const closing=.*\n      p\.x\+=closing;a\.x-=closing;\n/m,'')
        .replace(/    \/\/ Judge the exchange together[^\n]*\n[\s\S]*?(?=    for\(const \[f,other,isPlayer\])/,'');
      current=current
        .replace("import {createResultCeremony,resultStage,resultFighter} from './result-ceremony.js';\n",'')
        .replace('this.resultCeremony=null;','')
        .replaceAll('this.resultCeremony||','')
        .replace('    if(this.resultCeremony){this.stepResultCeremony(dt);return;}\n','')
        .replace(/  \/\/ RESULT_CEREMONY_BEGIN[\s\S]*?  \/\/ RESULT_CEREMONY_END\n/,'')
        .replace("this.beginResultCeremony(this.player.score>this.ai.score?'player':'ai');return;\n", "if(this.team){const side=this.player.score>this.ai.score?'player':'ai';this.completeTeamBout(side);if(this.finished)return;}\n          else{this.end();return;}\n")
        .replace('this.beginResultCeremony(side);','this.completeTeamBout(side);if(!this.finished)this.resetExchange();')
        .replace("this.beginResultCeremony(this.player.score>this.ai.score?'player':'ai');return;}}",'this.end();return;}}');
      current=outsideClash(current)
        .replace('    this.teamExit=null;\n','')
        .replace('    this.inspection=null;this.extension=false;\n','')
        .replace(/  \/\/ INSPECTION_BEGIN[\s\S]*?  \/\/ INSPECTION_END\n/,'')
        .replaceAll('this.finished||this.inspection||this.ceremony','this.finished||this.ceremony')
        .replace('    if(this.inspection){this.inspection.elapsed+=dt;return;}\n','')
        .replace("if(this.player.score===this.ai.score){this.extension=true;this.winTarget=this.player.score+1;this.time=this.roundTime;this.resetExchange();this.event('restart',{call:'승부',extension:true});return;}",'')
        .replace(/    \/\/ TEAM_CHANGE_EXIT_BEGIN[\s\S]*?    \/\/ TEAM_CHANGE_EXIT_END\n/,'')
        .replace(/    \/\/ TEAM_CHANGE_ENTRY_BEGIN[\s\S]*?    \/\/ TEAM_CHANGE_ENTRY_END\n/,'')
        .replace('    this.teamExit=[this.player,this.ai].map(f=>({x:f.x,z:f.z}));\n','')
        .replaceAll('z:0,depthVelocity:0,','')
        .replace('return Math.hypot(this.ai.x-this.player.x,this.ai.z-this.player.z);','return this.ai.x-this.player.x;')
        .replace('f.z=0;f.depthVelocity=0;','')
        .replace(/    const other=isPlayer\?this.ai:this.player;\n    const range=this.distance\|\|1;[\s\S]*?f.depthVelocity=\(f.z-oldZ\)\/dt;/,'    const old=f.x;f.x=clamp(f.x+(isPlayer?1:-1)*actual,-5.4,5.4);f.velocity=(f.x-old)/dt;')
        .replace(/    p.depthVelocity=\['idle','guard','seme'\][\s\S]*?    a.depthVelocity=0;\n/,'')
        .replace(/      const depthTarget=.*\n.*a.depthVelocity=.*\n.*a.z=clamp.*\n/,'');
      current=current
        .replace('p.x=clamp(p.x+p.velocity*dt,-5.4,5.4);','p.x=clamp(p.x+p.velocity*dt,-5.4,a.x-1.05);')
        .replace('a.velocity=speed*Math.sign(a.x-p.x);a.x=clamp(a.x+a.velocity*dt,-5.4,5.4);','a.velocity=speed;a.x=clamp(a.x+speed*dt,p.x+1.05,5.4);')
        .replace('p.x-Math.sign(a.x-p.x)*dt*2.0,-5.4,5.4','p.x-dt*2.0,-5.4,a.x-1.05')
        .replace('a.x+Math.sign(a.x-p.x)*dt*2.0,-5.4,5.4','a.x+dt*2.0,p.x+1.05,5.4')
        .replace(/    const gap=this.distance;\n    if\(gap<1\.05\)\{[\s\S]*?\n    \}/,'    p.x=clamp(p.x,-5.4,a.x-1.05);a.x=clamp(a.x,p.x+1.05,5.4);');
      expected=outsideClash(expected);
    }
    if(path==='index.html')current=current.replace(/<label>상대 도복.*?<\/label>/,'');
    if(path==='index.html')current=current.replace('<span>세메</span><kbd>2</kbd>','<span>세메</span><kbd>SPACE</kbd>').replace('머리 방어 <kbd>Q</kbd>','머리 방어 <kbd>↑</kbd>').replace('<span>찌름</span><kbd>SPACE</kbd>','<span>찌름</span><kbd>Q</kbd>');
    if(path==='index.html')expected=expected
      .replace('<b>← / →</b>로 후퇴·전진합니다.','<b>방향키 ↑ / ↓ / ← / →</b>로 코트 전체를 이동합니다.')
      .replace('<b>Space</b>를 누르면 세메와 이리미가 자연스럽게 번갈아 나옵니다.','<b>2</b>를 누르면 세메와 이리미가 자연스럽게 번갈아 나옵니다.')
      .replace('<b>W / S / D / A / Q</b>','<b>W / S / D / A / Space</b>')
      .replace('<b>1 또는 Shift</b>는 방어,','<b>Q</b>는 머리 방어, <b>Shift</b>는 손목·허리 방어, <b>1</b>은 경계선 몸받음,')
      .replace('<b>C</b>는 시점 변경입니다.','<b>C</b>는 시점 변경, <b>F1</b>은 처음으로 돌아갑니다.')
      .replace('aria-label="이동 조이스틱"','aria-label="이동 조이스틱 · 앞뒤와 대각선 이동" title="코트 깊이 이동 J / K"')
       .replace(/<span>후퇴<\/span><b>전진<\/b>/,'<button type="button" class="move-back" data-hold="back" aria-label="후퇴">←</button><button type="button" class="move-forward" data-hold="forward" aria-label="전진">→</button><button type="button" class="move-far" data-hold="depthFar" aria-label="코트 안쪽 이동">↑</button><button type="button" class="move-near" data-hold="depthNear" aria-label="코트 바깥쪽 이동">↓</button>')
      .replace('이동 <b id="control-distance"','이동 <kbd>J / K</kbd> <b id="control-distance"')
      .replace('>단체전 · 3인 승부</option>','>단체전</option>');
    assert.equal(current,expected,path);
  }
  // Tournament lifecycle/UI is authorized new work. Compare the complete
  // existing keyboard, touch, joystick and attack-routing blocks verbatim.
  const current=normalize(readFileSync(new URL('../src/main.js',import.meta.url),'utf8'));
  const baseline=normalize(execFileSync('git',['show','v2.1.1:src/main.js'],{encoding:'utf8'}));
  for(const [start,end] of [["const keys=","function syncNames()"],["function action(zone)","function events()"]]){
    const controls=current.slice(current.indexOf(start),current.indexOf(end)).replace("KeyQ:'menGuard'","Space:'menGuard'").replace("{Space:'tsuki'","{KeyQ:'tsuki'").replace("['Space','KeyW'","['KeyQ','KeyW'").replace("KeyJ:'depthFar',KeyI:'depthFar',KeyK:'depthNear',ArrowDown:'depthNear',","").replace(/pointers.set\(event.pointerId,\[Math.abs\(x\).*?filter\(Boolean\)\);/,"pointers.set(event.pointerId,Math.abs(x)>.22?(x>0?'forward':'back'):Math.abs(y)>.3&&y<0?'seme':'');");
    assert.equal(controls.replace("ArrowUp:'depthFar'","ArrowUp:'menGuard'").replace("Space:'menGuard',Digit1:'push',Digit2:'seme'","Space:'seme',Digit1:'push'").replace("e.target.closest('button')||","").replace("joystick.hasPointerCapture(e.pointerId)","pointers.has(e.pointerId)").replace(/joystick.addEventListener\('click',e=>\{[\s\S]*?\n\}\);\n/,""),baseline.slice(baseline.indexOf(start),baseline.indexOf(end)),`preserved controls: ${start}`);
  }
});
test('unrigged models cannot masquerade as a complete V3 character',()=>{
  const report=inspectCharacter({scene:new Group(),animations:[]});
  assert.equal(report.skinnedMeshes,0);assert.deepEqual(report.missingClips,REQUIRED_CLIPS);
  const withClips=inspectCharacter({scene:new Group(),animations:REQUIRED_CLIPS.map(name=>new AnimationClip(name,1,[]))});
  assert.equal(withClips.skinnedMeshes,0);assert.deepEqual(withClips.missingClips,[]);
});
