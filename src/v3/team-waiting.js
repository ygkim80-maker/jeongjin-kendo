export function waitingRoster(match){
 const size=match.team?match.teamSize:5,active=Math.min(size-1,Math.max(0,Number(match.bout||1)-1));
 const next=active+1<size?active+1:null;
 const rear=Array.from({length:size},(_,i)=>i).filter(i=>i!==active&&i!==next);
 while(rear.length<3)rear.push(size+rear.length);return {next,rear:rear.slice(0,3)};
}
export function handoffPose(index,elapsed,incoming=false){
 const sign=index===0?-1:1,old={x:sign*6.6,z:0},next={x:sign*7.6,z:-.35};
 const t=Math.max(0,Math.min(1,(elapsed+.25)/.10)),release=Math.max(0,Math.min(1,-elapsed/.05));
 return {teamWaiting:true,teamGreeting:Math.sin(t*Math.PI/2)*release,greetingTarget:{x:(old.x+next.x)/2,z:(old.z+next.z)/2},faceTarget:incoming?old:next};
}

const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function exitPresentation(state,index,ceremony){
 const sign=index===0?-1:1,total=ceremony.exitDuration+.65,t=ceremony.elapsed+total,walk=Math.max(.4,total-1.30),start=ceremony.exit[index];
 if(t<walk){const u=t/walk,p=smooth(u),speed=6*u*(1-u)/walk;return {...state,x:start.x+(sign*5.35-start.x)*p,z:(start.z??0)*(1-p),state:'entry',elapsed:t,faceTarget:{x:-sign*5.35,z:0},velocity:(sign*5.35-start.x)*speed,depthVelocity:-(start.z??0)*speed,teamWaiting:true};}
 if(t<walk+.55)return {...state,x:sign*5.35,z:0,state:'bow',elapsed:t-walk,faceTarget:{x:-sign*5.35,z:0},velocity:0,depthVelocity:0,teamWaiting:true};
 const u=Math.max(0,Math.min(1,(t-walk-.55)/.5)),p=smooth(u),greeting=ceremony.elapsed>=-.25;
 return {...state,x:sign*(5.35+1.25*p),z:0,state:p<1?'entry':'idle',elapsed:t,velocity:sign*1.25*6*u*(1-u)/.5,depthVelocity:0,teamWaiting:true,faceTarget:handoffPose(index,-.25).faceTarget,...(greeting?handoffPose(index,ceremony.elapsed):{})};
}

export const SIDE_WAITING_X=9.8;
export const SIDE_WAITING_Z=-1.5;
export function incomingWaitingState(index,ceremony){
 const duration=ceremony.exitDuration??1.55,span=Math.max(.5,duration-.20),u=Math.max(0,Math.min(1,(ceremony.elapsed+duration+.65)/span)),p=smooth(u),speed=6*u*(1-u)/span,sign=index===0?-1:1;
 return {x:sign*(SIDE_WAITING_X+(7.6-SIDE_WAITING_X)*p),z:SIDE_WAITING_Z+(-.35-SIDE_WAITING_Z)*p,velocity:sign*(7.1-SIDE_WAITING_X)*speed,depthVelocity:(-.85-SIDE_WAITING_Z)*speed};
}

// Waist-height sageto: the blade runs beside/behind the body, not toward the floor.
export const WAITING_HAND=[.22,-.04,-.015];
export const WAITING_BLADE=[0,-.035,-.9994];

// This model faces +Z: anatomical left is bind-space +X (arm index 1).
export const CARRY_ARM=1;
export const GREETING_ARM=0;
