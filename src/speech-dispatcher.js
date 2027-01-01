// Retain each utterance until completion. Fighter calls never cancel one another.
export function createSpeechDispatcher(synth,{schedule=setTimeout,unschedule=clearTimeout,maxPending=6}={}){
 let active=null,pending=[],startTimer=null,watchdog=null;
 function clearWatch(){if(watchdog!==null)unschedule(watchdog);watchdog=null;}
 function pump(){
  startTimer=null;if(active||!pending.length)return;
  const item=pending.shift();active=item;
  const finish=()=>{if(active!==item)return;clearWatch();active=null;pump();};
  item.utterance.onend=finish;item.utterance.onerror=finish;
  watchdog=schedule(()=>{if(active!==item)return;active=null;watchdog=null;synth.cancel();startTimer=schedule(pump,40);},4000);
  if(synth.paused)synth.resume();
  try{synth.speak(item.utterance);}catch{finish();}
 }
 function stop(){
  pending=[];active=null;clearWatch();if(startTimer!==null)unschedule(startTimer);startTimer=null;synth.cancel();
 }
 return {
  enqueue(utterance,role){
   if(role==='referee'){
    const hadActive=active!==null;pending=[];active=null;clearWatch();
    if(startTimer!==null)unschedule(startTimer);startTimer=null;
    if(hadActive)synth.cancel();
    pending.push({utterance,role});startTimer=schedule(pump,hadActive?40:0);return;
   }
   if(pending.length>=maxPending)pending.shift();pending.push({utterance,role});
   if(!active&&startTimer===null)pump();
  },stop,
  get pendingCount(){return pending.length;},get activeRole(){return active?.role??null;}
 };
}
