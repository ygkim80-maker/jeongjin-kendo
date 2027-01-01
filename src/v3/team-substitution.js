import {handoffPose,exitPresentation,incomingWaitingState} from './team-waiting.js';
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};

// Outgoing and incoming competitors are separate actor instances.
export class TeamSubstitution {
  constructor(active,reserve){this.active=active;this.reserve=reserve;this.change=null;}
  advance(ceremony,dt){
    let started=false,switched=false;
    if(!this.change&&ceremony?.exit&&ceremony.elapsed<0){
      this.change={old:this.active,next:this.reserve,elapsed:0,swapped:false};started=true;
      for(const actor of this.reserve)actor.root.visible=true;
    }
    const c=this.change;
    if(!c)return {started,switched,extras:[]};
    if(!c.swapped&&!ceremony){
      for(const actor of c.next)actor.root.visible=false;
      this.change=null;return {started:false,switched:false,extras:[]};
    }
    if(!c.swapped&&ceremony.elapsed>=0){
      c.swapped=true;this.active=c.next;this.reserve=c.old;switched=true;
    }
    if(c.swapped)c.elapsed+=dt;
    const progress=Math.min(1,c.elapsed/3);
    const extras=(c.swapped?c.old:c.next).map((actor,i)=>{
      const sign=i===0?-1:1;
      return {actor,isPlayer:i===0,state:{x:sign*(c.swapped?6.6+progress:7.6),z:c.swapped?-4*progress:-.35,
        state:'entry',elapsed:c.elapsed,velocity:c.swapped?sign/3:0,depthVelocity:c.swapped?-4/3:0,zone:'men',...(!c.swapped?incomingWaitingState(i,ceremony):{}),...handoffPose(i,c.swapped ? .01 : ceremony.elapsed,!c.swapped),...(c.swapped?{faceTarget:{x:sign*8.6,z:-8},teamGreeting:0}:{})}};
    });
    if(c.swapped&&progress>=1){for(const actor of c.old)actor.root.visible=false;this.change=null;}
    return {started,switched,extras};
  }
  entryState(state,index,ceremony){
    if(this.change&&!this.change.swapped&&ceremony?.exit&&ceremony.elapsed<0)return exitPresentation(state,index,ceremony);
    const carry=ceremony&&ceremony.elapsed>=0&&ceremony.elapsed<3.10?{teamWaiting:true,teamWaitingWeight:1-smooth((ceremony.elapsed-2.55)/.55),teamGreeting:0}:{};
    if(!this.change?.swapped||!ceremony||ceremony.elapsed<0||ceremony.elapsed>=.9)return {...state,...carry};
    const weight=1-smooth(ceremony.elapsed/.9);
    return {...state,...carry,x:state.x+(index===0?-1:1)*2.25*weight,z:state.z-.35*weight};
  }
  reset(){for(const actor of this.reserve)actor.root.visible=false;for(const actor of this.active)actor.root.visible=true;this.change=null;}
}
