import {Dojo} from '../scene.js';
import {Match,strikeWind,TIMING} from '../engine.js';
import {attackTravel,isPassingCut} from '../footwork.js';
import {preparationTime} from '../motion.js';
const $=id=>document.getElementById(id),dojo=new Dojo($('scene')),match=new Match(()=>.99);
let playing=true,slow=false,time=0,last=0,view=0,referee=false,whiteFlag=false,frames=0,samples=0,milliseconds=0,teamMode=false;
const teamButton=document.createElement('button');teamButton.textContent='선수 교체 확인';document.querySelector('header').append(teamButton);
teamButton.onclick=()=>{
  dojo.resetTeamActors();dojo.highlightState=null;teamMode=true;referee=false;playing=true;$('toggle').textContent='일시정지';
  match.reset({team:true,teamSize:5});dojo.setNames('이전 선봉','이전 선봉');match.completeTeamBout('player');match.resetExchange();
};
const flagButton=document.createElement('button');flagButton.textContent='홍기 판정';document.querySelector('header').append(flagButton);
flagButton.onclick=()=>{whiteFlag=!whiteFlag;referee=true;flagButton.textContent=whiteFlag?'백기 판정':'홍기 판정';};
const replayButton=document.createElement('button');replayButton.textContent='득점 다시 보기';document.querySelector('header').append(replayButton);
replayButton.onclick=()=>{referee=false;dojo.highlight({player:true,zone:zone(),startX:-1.12,opponentX:1.12});};
const replayContact=document.createElement('button');replayContact.textContent='리플레이 타격 정지';document.querySelector('header').append(replayContact);
replayContact.onclick=()=>{referee=false;dojo.highlight({player:true,zone:zone(),startX:-1.12,opponentX:1.12});dojo.highlightState.elapsed=wind();dojo.highlightState.paused=true;};
const attacks=new Set(['men','smallMen','kote','do','gyakuDo','hikiDo','hikiMen','tsuki','kaeshiDo']);
const zone=()=>$('action').value==='kaeshiDo'?'do':$('action').value;
// Passing cuts remain active for .85s in the engine. The old reviewer used
// the .29s non-passing recovery and cut off most of the offending run-out.
const wind=()=>strikeWind(zone(),true,3),duration=()=>wind()+(isPassingCut(zone())?.85:TIMING.recovery);
function reset(){teamMode=false;dojo.resetTeamActors();time=0;dojo.highlightState=null;dojo.player.plantedFeet=null;dojo.player.lastFootTargets=null;dojo.player.plantPhase=-1;}
$('action').onchange=reset;
$('toggle').onclick=()=>{playing=!playing;$('toggle').textContent=playing?'일시정지':'재생';};
$('slow').onclick=()=>{slow=!slow;$('slow').textContent=slow?'속도 0.25×':'속도 1×';};
function seek(t){playing=false;time=t;dojo.highlightState=null;$('toggle').textContent='재생';dojo.player.plantedFeet=null;dojo.player.plantPhase=-1;}
$('time').oninput=()=>seek(Number($('time').value)*duration());
$('chamber').onclick=()=>seek(preparationTime(zone(),wind()));
$('contact').onclick=()=>seek(wind());
$('side').onclick=()=>{view=(view+1)%3;referee=false;};
$('referee').onclick=()=>{referee=!referee;};
dojo.beforeRender=()=>{
  if(teamMode){for(const ref of dojo.referees)ref.red.parent.visible=true;dojo.camera.position.set(0,6,17);dojo.camera.lookAt(0,1,0);return;}
  if(dojo.highlightState&&!referee)return; // Use the actual game's replay camera.
  // Isolate the official while reviewing either flag: the players otherwise
  // stand between this camera and the chief referee and conceal the sleeves.
  dojo.player.root.visible=!referee;dojo.ai.root.visible=!referee;
  dojo.referees[2].red.parent.visible=referee;
  if(referee){dojo.camera.position.set(1.4,2.3,-1.25);dojo.camera.lookAt(0,1.5,3.15);}
  else{const poses=[[0,3.5,7.4],[5.8,2.8,1.8],[-5.8,2.8,1.8]];dojo.camera.position.set(...poses[view]);dojo.camera.lookAt(0,1.25,0);}
};
dojo.charactersReady.then(()=>{$('status').textContent='게임 모델 연결 완료 · 전체 기술/심판/경기장 검토';}).catch(e=>{$('status').textContent=`모델 오류: ${e.message}`;});
function frame(now){
  const dt=Math.min(.04,(now-last)/1000||0);if(last&&now-last<200){milliseconds+=now-last;samples++;}last=now;
  if(teamMode){
    if(playing&&match.ceremony)match.step(dt*(slow?.25:1));
    for(const event of match.drain())if(event.type==='team_enter')dojo.setNames('다음 2위','다음 2위');
    dojo.render(match,playing?dt:0,true);
    $('phase').textContent=match.ceremony?.elapsed<0?'이전 선수 퇴장 · 다음 선수 대기':match.ceremony?'다음 선수 입장':'선수 교체 완료';
    $('status').textContent='서로 다른 선수 4명 · 이전 선수는 장외로 퇴장, 다음 선수는 대기 위치에서 입장';
    requestAnimationFrame(frame);return;
  }
  if(playing)time=(time+dt*(slow?.25:1))%(duration()+.65);
  const selected=$('action').value,attack=attacks.has(selected),elapsed=Math.min(time,duration());
  Object.assign(match.player,{x:-1.12,velocity:0,state:attack?(time<=duration()?'attack':'idle'):selected==='menGuard'||selected==='guard'?'guard':selected==='jodan'?'idle':selected,zone:zone(),elapsed,counter:selected==='kaeshiDo',guardStyle:selected==='guard'?1:0,contactX:null});
  if(attack){match.player.x+=attackTravel(elapsed,wind(),zone());if(isPassingCut(zone())&&elapsed>=wind()){match.player.contactX=-1.12+attackTravel(wind(),wind(),zone());match.player.contactGap=1.12-match.player.contactX;}}
  if(referee&&whiteFlag)match.player.state='hit';
  Object.assign(match.ai,{x:1.12,velocity:0,state:'idle'});match.clock=time;match.level=3;match.stance=selected==='jodan'?'jodan':'chudan';match.pointWait=referee?1:0;
  dojo.render(match,dt,true);
  $('time').value=String(Math.min(1,time/duration()));$('phase').textContent=!attack?$('action').selectedOptions[0].textContent:elapsed<wind()-.11?'준비':elapsed<wind()?'타격 진입':elapsed<wind()+.075?'타격':'잔심·복귀';
  if(++frames%45===0&&samples){$('status').textContent=`${dojo.characterStatus==='ready'?'게임 모델 연결 완료':'모델 로드 중'} · 평균 프레임 간격 ${(milliseconds/samples).toFixed(1)}ms · 8개 공격 + 받아허리 + 방어·자세`;milliseconds=samples=0;}
  requestAnimationFrame(frame);
}requestAnimationFrame(frame);
