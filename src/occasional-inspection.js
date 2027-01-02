export class OccasionalInspection {
 constructor(random=Math.random){this.random=random;this.reset();}
 reset(){this.boutKey=null;this.plan=null;this.sinceStop=Infinity;this.used=false;}
 update(match,dt){
  if(match.practice||match.finished||match.resultCeremony)return false;
  const key=String(match.bout);
  if(key!==this.boutKey){
   this.boutKey=key;this.used=false;
   this.plan=this.random()<.18?{after:35+this.random()*75,reason:this.random()<.5?'죽도 점검':'도복·호구 점검'}:null;
  }
  if(match.inspection){
   this.used=true;this.plan=null;this.sinceStop=0;
   if(match.inspection.automatic&&match.inspection.elapsed>=4.5)match.completeInspection();
   return false;
  }
  if(match.ceremony||match.pointWait>0||match.stoppage>0)return false;
  this.sinceStop+=dt;
  if(this.used||!this.plan||this.sinceStop<90||match.extension||match.representative||match.time<20)return false;
  if(match.roundTime-match.time<this.plan.after)return false;
  if(match.forcedRetreat>0||match.tsubaFight||[match.player,match.ai].some(f=>!['idle','guard','seme'].includes(f.state)||f.clinch))return false;
  if(!match.requestInspection(this.plan.reason))return false;
  match.inspection.automatic=true;this.used=true;this.plan=null;this.sinceStop=0;return true;
 }
}
