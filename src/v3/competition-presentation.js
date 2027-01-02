import {competitorFlagSign} from './competitor-identity.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// Three independent observation stations, with a quiet zone that avoids
// constantly dragging an official after every small change of distance.
export function observationTarget(home,index,x,z,spread,ceremony=false){
  if(ceremony)return {x:home.x,z:home.z};
  const follow=clamp(x,-3.1,3.1);
  return {x:home.x+follow*[.48,.62,.72][index],
    z:home.z+clamp(z,-.65,.65)+Math.sign(home.z)*Math.min(.50,spread*.24)};
}

export function flagDecision(pointWait,index,playerHit){
  if(pointWait<=0)return 0;
  // The chief's first response is followed by the two side officials.
  return 2.3-pointWait>=[.12,.23,.055][index]?competitorFlagSign(playerHit?'ai':'player'):0;
}

export function spectatorReaction(elapsed,index){
  const delay=.16+(index%7)*.085;
  if(elapsed<delay||elapsed>delay+1.65)return 0;
  const t=(elapsed-delay)/1.65;
  return Math.sin(Math.PI*t)**2;
}
