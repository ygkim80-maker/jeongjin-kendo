import {competitorFlagSign} from './v3/competitor-identity.js';
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function createResultCeremony(match,side){
 const starts=[match.player,match.ai].map(f=>({x:f.x,z:f.z??0,home:f.home}));
 const align=Math.max(1.3,...starts.map(f=>Math.hypot(f.home-f.x,f.z)/1.7));
 const wins={player:match.teamScore.player+(side==='player'?1:0),ai:match.teamScore.ai+(side==='ai'?1:0)},points={player:match.teamPoints.player+match.player.score,ai:match.teamPoints.ai+match.ai.score};
 const continues=match.team&&!match.representative&&(match.bout<match.teamSize||(wins.player===wins.ai&&points.player===points.ai));
 return {side,team:match.team,continues,starts,elapsed:0,align,stage:'align',stageTime:0,announced:false};
}
export function resultStage(c){
 const t=c.elapsed;
 if(t<c.align)return ['align',t];
 if(t<c.align+.45)return ['settle',t-c.align];
 if(t<c.align+2.65)return ['declare',t-c.align-.45];
 if(c.team&&c.continues)return ['done',0];
 if(t<c.align+4.65)return ['retreat',t-c.align-2.65];
 if(t<c.align+5.30)return ['bow',t-c.align-4.65];
 if(t<c.align+6.65)return ['leave',t-c.align-5.30];
 return ['done',0];
}
export function resultFighter(c,index){
 const start=c.starts[index],sign=index===0?-1:1,[stage,t]=resultStage(c),other={x:c.starts[1-index].home,z:0};
 const base={x:start.home,z:0,state:'idle',elapsed:0,velocity:0,depthVelocity:0,faceTarget:other};
 if(stage==='align'){
  const u=Math.min(1,t/c.align),p=smooth(u),speed=6*u*(1-u)/c.align;
  const crossing=c.starts[0].x>c.starts[1].x,lane=crossing?sign*.9:0;
  return {...base,x:start.x+(start.home-start.x)*p,z:start.z*(1-p)+lane*Math.sin(Math.PI*u),state:'entry',elapsed:t,velocity:(start.home-start.x)*speed,depthVelocity:-start.z*speed+lane*Math.PI*Math.cos(Math.PI*u)/c.align};
 }
 if(stage==='retreat'){const u=t/2,p=smooth(u);return {...base,x:start.home+(sign*5.35-start.home)*p,state:'entry',elapsed:t,velocity:(sign*5.35-start.home)*6*u*(1-u)/2,teamWaiting:true};}
 if(stage==='bow')return {...base,x:sign*5.35,state:'bow',elapsed:t,teamWaiting:true};
 if(stage==='leave'){const u=t/1.35,p=smooth(u);return {...base,x:sign*(5.35+2.25*p),z:-.35*p,state:'entry',elapsed:t,velocity:sign*2.25*6*u*(1-u)/1.35,depthVelocity:-.35*6*u*(1-u)/1.35,teamWaiting:true,faceTarget:{x:sign*9.8,z:-1.5}};}
 return base;
}
export function victoryFlag(c,index){
 if(!c||c.stage!=='declare'||!c.side||c.stageTime<[.12,.23,.055][index])return 0;
 return competitorFlagSign(c.side);
}
