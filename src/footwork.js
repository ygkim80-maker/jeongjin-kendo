const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function limitFootReach(ankle,hipX){
  // Never leave a world-planted foot behind a rapidly advancing pelvis.
  const dx=ankle.x-hipX,dz=ankle.z;
  const distance=Math.hypot(dx,dz),scale=distance>.42?.42/distance:1;
  ankle.x=hipX+dx*scale;ankle.z=dz*scale;
  return ankle;
}
// Visual weight shift only: does not alter reach, rules, or blade direction.
export function menEntryPose(elapsed,wind){
  const lead=Math.min(wind,.18);
  const progress=Math.max(0,Math.min(1,(elapsed-wind+lead)/lead));
  const lift=Math.sin(Math.PI*progress);
  const compression=Math.sin(Math.PI*Math.max(0,Math.min(1,(elapsed-wind)/.15)));
  return {
    footLift:.125*lift,
    bodyHeight:.064*lift-.040*compression,
    lean:.044*lift+.032*compression,
  };
}
export function attackWeight(elapsed,wind,zone){
  if(zone==='men')return menEntryPose(elapsed,wind).bodyHeight;
  const p=Math.max(0,Math.min(1,(elapsed-wind+.14)/.14));
  const air=zone==='smallMen'?.035:0;
  const landing=Math.max(0,Math.min(1,(elapsed-wind)/.16));
  const compression=.025;
  return air*Math.sin(p*Math.PI)-compression*Math.sin(landing*Math.PI);
}
// Low-clearance follow-through steps. One foot stays grounded throughout.
export function followStep(elapsed,wind){
  const elapsedStep=Math.max(0,elapsed-wind),duration=.24;
  const phase=Math.floor(elapsedStep/duration),progress=(elapsedStep-phase*duration)/duration;
  return {phase,swing:phase%2,blend:smooth(progress),lift:Math.sin(progress*Math.PI)*.018};
}
// Keep the attack on the target line through contact.  Only the zanshin
// follow-through may carry the fighter into the passing lane.
export function attackPassProgress(elapsed,wind){return smooth((elapsed-wind)/.20);}
export const isPassingCut=zone=>['men','smallMen','kote','do','gyakuDo'].includes(zone);
// After contact, advance and clear the shoulder together. A smooth diagonal
// replaces the former side-step-then-forward right angle.
export function strikeFinish(elapsed,wind,gap,zone){
  const t=Math.max(0,Math.min(1,(elapsed-wind)/.80));
  // Carry momentum through contact instead of stopping there and slowly
  // accelerating a second time. Hermite start slope .9, end slope zero.
  if(zone==='kote'){
    const evade=smooth((elapsed-wind)/.24);
    return {forward:.16*evade,lateral:.48*evade};
  }
  const distance=Math.max(0,gap+.62);
  const entrySpeed=(attackTravel(wind,wind,zone)-attackTravel(wind-.001,wind,zone))/.001;
  const slope=(zone==='men'||zone==='smallMen')&&distance>0?Math.min(3,.80*entrySpeed/distance):.9;
  const progress=(-2*t*t*t+3*t*t)+slope*(t*t*t-2*t*t+t),forward=distance*progress;
  // One progress parameter for both axes. Saturating the side motion before
  // the forward motion ended produced the visible corner in the old path.
  return {forward,lateral:1.30*progress};
}
// Cumulative forward displacement: never rewind a committed strike to its starting point.
export function attackTravel(elapsed,wind,zone='do'){
  const drive=smooth((elapsed-(wind-.14))/.14),follow=smooth((elapsed-wind)/.20);
  // Big men commits through the target: the contact step is decisive, then
  // the trailing foot gathers while the body clears along the passing lane.
  if(zone==='men'||zone==='smallMen'){
    const u=Math.max(0,Math.min(1,1+(elapsed-wind)/Math.min(wind,.17)));
    const coast=Math.max(0,Math.min(1,(elapsed-wind)/.20));
    // Keep forward speed at contact. The same drive carries through a miss,
    // while a valid contact hands off to the diagonal passing trajectory.
    const reach=zone==='men'?.82:.60;
    const contactSlope=.65;
    const speed=reach*contactSlope/Math.min(wind,.17);
    return reach*(smooth(u)+contactSlope*u*u*(u-1))+speed*.20*(coast-.5*coast*coast);
  }
  if(zone==='hikiMen')return -.22*drive-.38*follow;
  if(zone==='hikiDo')return -.34*drive-.46*follow;
  if(zone==='do')return .44*drive+.36*follow;
  if(zone==='gyakuDo')return .42*drive+.34*follow;
  if(zone==='kote')return .48*drive+.38*follow;
  // Tsuki commits one clear, longer step into the throat line.  Its follow
  // through is restrained, unlike a cut which must pass the opponent.
  if(zone==='tsuki')return .58*drive+.18*follow;
  return .38*drive+.28*follow;
}
export function attackFeet(elapsed,wind,zone='do'){
  const travel=attackTravel(elapsed,wind,zone),drive=smooth((elapsed-(wind-.14))/.14);
  const follow=smooth((elapsed-wind)/.20),collect=smooth((elapsed-wind-.02)/.21);
  if(zone==='hikiDo'||zone==='hikiMen')return {frontOffset:-travel*(1-collect),backOffset:-.21*drive+.21*follow,backLift:.04*Math.sin(drive*Math.PI)};
  const reach=zone==='men'?.34:zone==='smallMen'?.26:zone==='kote'?.27:zone==='gyakuDo'?.10:.20;
  return {frontOffset:reach*(drive-follow),backOffset:-Math.min(.38,travel)*(1-collect),backLift:.07*Math.sin(collect*Math.PI)};
}
