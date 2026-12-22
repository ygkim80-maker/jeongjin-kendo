import {strikeWind} from '../engine.js';
import {attackTravel,isPassingCut} from '../footwork.js';

export function replayActors(point,player,ai,level,elapsed){
  const actor={...(point.player?player:ai)},defender={...(point.player?ai:player)};
  const start=point.startX??actor.x,opponent=point.opponentX??defender.x,sign=point.player?1:-1;
  const wind=strikeWind(point.zone,point.player,level);
  Object.assign(actor,{x:start+sign*attackTravel(elapsed,wind,point.zone),z:point.contactDepth??0,depthVelocity:0,state:'attack',zone:point.zone,elapsed,velocity:0,training:false,counter:!!point.counter,contactX:null,contactGap:null});
  if(isPassingCut(point.zone)&&elapsed>=wind){actor.contactX=start+sign*attackTravel(wind,wind,point.zone);actor.contactGap=Math.hypot((point.wristTarget?.x??opponent)-actor.contactX,(point.opponentDepth??0)-actor.z);}
  Object.assign(defender,{x:opponent,z:point.opponentDepth??0,depthVelocity:0,state:'idle',velocity:0,contactX:null,contactGap:null});
  if(point.wristTarget){
    const target=point.wristTarget;
    const targetElapsed=target.elapsed+elapsed-wind;
    if(targetElapsed>=0&&elapsed<=wind){
      const targetWind=strikeWind(target.zone,!point.player,level);
      const remaining=attackTravel(target.elapsed,targetWind,target.zone)-attackTravel(targetElapsed,targetWind,target.zone);
      Object.assign(defender,{x:target.x+sign*remaining,state:'attack',zone:target.zone,elapsed:targetElapsed,counter:false});
    }else if(elapsed>wind){
      Object.assign(defender,{x:target.x,state:'hit',elapsed:elapsed-wind});
    }
  }
  return {actor,defender,wind};
}
