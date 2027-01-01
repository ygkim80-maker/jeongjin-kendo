// TTS is one channel: never replay an earlier technique during a later attack.
export function createSpeechDispatcher(synth,{schedule=setTimeout,unschedule=clearTimeout}={}){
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
   // Referee wins, then the controlled blue fighter. No delayed opponent queue.
   if(active?.role==='referee'||pending.some(item=>item.role==='referee'))return;
   if(role==='fighter-white'&&(active?.role==='fighter-blue'||pending.some(item=>item.role==='fighter-blue')))return;
   const hadActive=active!==null;
   active=null;clearWatch();if(startTimer!==null)unschedule(startTimer);startTimer=null;
   if(hadActive)synth.cancel();
   pending=[{utterance,role}];
   startTimer=schedule(pump,hadActive?40:0);
  },stop,
  get pendingCount(){return pending.length;},get activeRole(){return active?.role??null;}
 };
}
