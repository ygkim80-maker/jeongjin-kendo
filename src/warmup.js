import {Dojo} from './scene.js';
import {Match} from './engine.js';
const $=id=>document.getElementById(id);
const dojo=new Dojo($('scene')),match=new Match();match.reset({practice:true});
dojo.ai.root.visible=false;
for(const flags of dojo.referees)flags.red.parent.visible=false;
match.player.x=-.3;match.ai.x=.3;match.player.state='idle';match.ai.state='idle';
let running=false,count=0,phase=null,rest=0,last=0,credited=false;
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
function ui(){
  $('count').textContent=`${count} / ${$('goal').value}`;
  $('toggle').textContent=running?'일시정지':'시작';
}
function strike(){
  if(!running||phase!==null||count>=Number($('goal').value))return;
  phase=0;credited=false;rest=0;
}
function reset(){running=false;count=0;phase=null;rest=0;match.player.state='idle';match.player.elapsed=0;$('cue').textContent='준비 · 중단 자세';ui();}
$('toggle').onclick=()=>{if(count>=Number($('goal').value))reset();running=!running;ui();};
$('reset').onclick=reset;$('strike').onclick=strike;
for(const id of ['drill','goal','tempo'])$(id).onchange=reset;
window.addEventListener('keydown',e=>{if(e.code==='Space'&&!['SELECT','INPUT','BUTTON','A'].includes(document.activeElement.tagName)){e.preventDefault();if(!e.repeat)strike();}});
function frame(now){
  const dt=Math.min(.04,(now-last)/1000||0);last=now;
  const cycle=60/Number($('tempo').value),fast=$('drill').value==='fast';
  if(running){
    match.clock+=dt;
    if(phase===null){rest+=dt;if($('auto').checked&&rest>=.2)strike();}
    if(phase!==null){
      phase+=dt;
      const t=phase/cycle;
      match.player.state='attack';
      // Full overhead preparation even at a quicker training tempo. Scale
      // playback rather than changing any match attack timings or scoring.
      match.player.zone='men';
      match.player.elapsed=Math.min(phase/(cycle*.58)*( .24+.29),.24+.29);
      if(!credited&&match.player.elapsed>=.24){count++;credited=true;ui();}
      $('cue').textContent=t<.22?'검 들어 올리기':t<.58?'정면 머리 · 전진':'중단으로 · 후퇴';
      if(t>=1){phase=null;match.player.state='idle';match.player.elapsed=0;rest=0;if(count>=Number($('goal').value)){running=false;$('cue').textContent='수련 완료 · 중단 자세';ui();}}
    }
  }
  // Training uses bounded forward/back motion, never a scoring/pass-through.
  const p=phase===null?0:phase/cycle;
  const forward=smooth(p/.35),back=smooth((p-.58)/.42);
  match.player.x=-.3+(fast?.32:.45)*(forward-back);
  match.player.velocity=0;match.player.contactX=null;
  dojo.beforeRender=()=>{dojo.player.root.position.z=0;};
  dojo.render(match,running?dt:0,true);
  requestAnimationFrame(frame);
}
ui();requestAnimationFrame(frame);
