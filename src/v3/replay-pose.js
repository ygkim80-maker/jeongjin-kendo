import {strikeWind} from '../engine.js';
import {attackTravel,isPassingCut} from '../footwork.js';

export function replayActors(point,player,ai,level,elapsed){
  const actor={...(point.player?player:ai)},defender={...(point.player?ai:player)};
  const start=point.startX??actor.x,opponent=point.opponentX??defender.x,sign=point.player?1:-1;
  const wind=strikeWind(point.zone,point.player,level);
  Object.assign(actor,{x:start+sign*attackTravel(elapsed,wind,point.zone),state:'attack',zone:point.zone,elapsed,velocity:0,training:false,counter:!!point.counter,contactX:null,contactGap:null});
  if(isPassingCut(point.zone)&&elapsed>=wind){actor.contactX=start+sign*attackTravel(wind,wind,point.zone);actor.contactGap=Math.abs(opponent-actor.contactX);}
  Object.assign(defender,{x:opponent,state:'idle',velocity:0,contactX:null,contactGap:null});
  return {actor,defender,wind};
}
