import {createResultCeremony,resultStage,resultFighter} from './result-ceremony.js';
import {attackTravel,isPassingCut} from './footwork.js';
export const NAMES = {men:'큰머리',smallMen:'머리',hikiMen:'퇴격머리',kote:'손목',do:'허리',tsuki:'찌름',hikiDo:'퇴격허리',gyakuDo:'역허리'};
export const TIMING={playerWind:.19,recovery:.29,aiWind:level=>clamp(.82-level*.055,.24,.76)};
// Big men needs a readable overhead chamber before the final fast cut.  Small
// men remains the compact quick option, so the two techniques no longer look
// like the same strike at nearly identical speed.
export const strikeWind=(zone,isPlayer,level)=>isPlayer?(zone==='men'?.24:zone==='smallMen'?.10:['do','hikiDo','gyakuDo'].includes(zone)?.25:TIMING.playerWind):TIMING.aiWind(level);
export const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const attacks = ['men','smallMen','hikiMen','kote','do','tsuki','hikiDo','gyakuDo'];
// The scoring window follows the physical end of the animated shinai.  This
// keeps a visual miss from becoming an invisible ippon at either extreme.
const CONTACT_RANGE={men:[1.58,2.52],smallMen:[1.45,2.35],hikiMen:[1.05,1.78],kote:[1.66,2.30],do:[1.68,2.28],hikiDo:[1.05,1.72],gyakuDo:[1.68,2.28],tsuki:[1.52,2.22]};
const DIFFICULTY = {
  1:{guard:.15,evade:.06,attackDelay:1.55,point:.83},
  2:{guard:.28,evade:.12,attackDelay:1.28,point:.72},
  3:{guard:.42,evade:.19,attackDelay:1.03,point:.62},
  4:{guard:.55,evade:.27,attackDelay:.84,point:.53},
  5:{guard:.68,evade:.35,attackDelay:.68,point:.45},
  6:{guard:.72,evade:.38,attackDelay:.58,point:.42},
  7:{guard:.76,evade:.41,attackDelay:.49,point:.39},
  8:{guard:.80,evade:.44,attackDelay:.41,point:.36},
  9:{guard:.84,evade:.47,attackDelay:.34,point:.33},
  10:{guard:.88,evade:.50,attackDelay:.27,point:.30},
};
export class Match {
  constructor(random = Math.random) { this.random=random; this.reset(); }
  reset({level=2,practice=false,team=false,teamSize=3,ruleSet='quick'}={}) {
    this.teamExit=null;
    this.inspection=null;this.extension=false;this.resultCeremony=null;
    this.level=level; this.practice=practice;this.team=team;this.teamSize=teamSize;this.ruleSet=ruleSet;this.teamScore={player:0,ai:0};this.teamPoints={player:0,ai:0};this.teamResults=[];this.pointSequence=[];this.bout=1;this.representative=false;this.roundTime=ruleSet==='standard'?240:180;this.time=this.roundTime;this.clock=0;this.winTarget=2;
    this.player=this.fighter(-2.65); this.ai=this.fighter(2.65);
    this.pressure=0; this.opening=0;this.clinchTime=0;this.clinchLimit=2.3;this.forcedRetreat=0;this.stoppage=0;this.pendingPenalty=null; this.aiThink=1.8; this.aiTactic='probe'; this.aiTacticTime=.8; this.lastAiZone=null;this.pointWait=0;this.counterWindow=0;this.aiGuard=0;this.aiEvade=0;this.tsubaFight=false;this.foulCooldown=14+this.random()*10;
    this.finished=false; this.winner=null; this.events=[]; this.stats={attacks:0,blocks:0,valid:0,contacts:0,parries:0};this.stance='chudan';this.ceremony=null;
  }
  fighter(x) { return {x,z:0,depthVelocity:0,home:x,velocity:0,state:'idle',elapsed:0,zone:'men',resolved:false,score:0,points:[],warnings:0,guardTime:0,guardHeld:0,guardStyle:0,semeStyle:0,semeSwitch:0,irimi:false,clinch:false,impact:0,counter:false,startDistance:99,pushHeld:false,pushCooldown:0,force:0}; }
  get distance(){ return Math.hypot(this.ai.x-this.player.x,this.ai.z-this.player.z); }
  get inRange(){return this.distance>=1.25&&this.distance<=2.65;}
  event(type,extra={}){this.events.push({type,...extra});}
  drain(){const e=this.events;this.events=[];return e;}
  engageTsuba(maxDistance=1.36){
    if(this.finished||this.resultCeremony||this.inspection||this.ceremony||this.pointWait>0||this.forcedRetreat>0||this.distance>=maxDistance)return false;
    this.tsubaFight=true;this.clinchTime=0;
    // E는 근접 중인 상대의 예약 공격보다 우선한다. 코등이가 닿는
    // 간격을 고정해 몸통이 겹쳐 보이지 않게 한다.
    const center=(this.player.x+this.ai.x)/2;
    if(maxDistance===1.36){
      this.player.x=center-.59;this.ai.x=center+.59;
    }
    for(const fighter of [this.player,this.ai]){
      Object.assign(fighter,{state:'clinch',elapsed:0,velocity:0,clinch:true,contactX:null,contactGap:null});
    }
    this.event('tsuba');return true;
  }
  beginCeremony(call='시작'){
    this.ceremony={elapsed:0,call};
    Object.assign(this.player,{x:-5.35,z:0,depthVelocity:0,state:'entry',elapsed:0,velocity:0});
    Object.assign(this.ai,{x:5.35,z:0,depthVelocity:0,state:'entry',elapsed:0,velocity:0});
    this.event('ceremony',{stage:'enter'});
  }
  stepCeremony(dt){
    // TEAM_CHANGE_EXIT_BEGIN
    if(this.ceremony.exit&&this.ceremony.elapsed<0){
      const c=this.ceremony;c.elapsed=Math.min(0,c.elapsed+dt);
      if(c.elapsed===0)this.event('team_enter');
      const progress=clamp((c.elapsed+c.exitDuration+.65)/c.exitDuration,0,1);
      for(const [i,f] of [this.player,this.ai].entries()){
        const start=c.exit[i],boundary=i===0?-6.6:6.6;
        const lane=c.exit[0].x>c.exit[1].x?(i===0?-.70:.70):0;
        f.x=start.x+(boundary-start.x)*progress;f.z=start.z*(1-progress)+lane*Math.sin(progress*Math.PI);
        f.state=progress<1?'entry':'bow';f.elapsed=progress<1?progress*c.exitDuration:c.elapsed+.65;
        f.velocity=progress<1?(boundary-start.x)/c.exitDuration:0;
        f.depthVelocity=progress<1?(-start.z+lane*Math.PI*Math.cos(progress*Math.PI))/c.exitDuration:0;
      }
      if(c.elapsed===0)for(const [i,f] of [this.player,this.ai].entries())Object.assign(f,{x:i===0?-5.35:5.35,z:0,state:'entry',elapsed:0,velocity:0,depthVelocity:0});
      return;
    }
    // TEAM_CHANGE_EXIT_END
    const c=this.ceremony;c.elapsed+=dt;const t=c.elapsed,p=this.player,a=this.ai;
    if(t<.9){const k=t/.9;p.x=-5.35+1.08*k;a.x=5.35-1.08*k;p.state=a.state='entry';p.elapsed=a.elapsed=t;p.velocity=1.2;a.velocity=-1.2;return;}
    if(t<1.52){p.x=-4.27;a.x=4.27;p.state=a.state='bow';p.elapsed=a.elapsed=t-.9;p.velocity=a.velocity=0;return;}
    if(t<2.55){const k=(t-1.52)/1.03;p.x=-4.27+1.62*k;a.x=4.27-1.62*k;p.state=a.state='approach';p.elapsed=a.elapsed=t-1.52;p.velocity=1.58;a.velocity=-1.58;return;}
    if(t<3.10){p.x=p.home;a.x=a.home;p.state=a.state='draw';p.elapsed=a.elapsed=t-2.55;p.velocity=a.velocity=0;return;}
    p.x=p.home;a.x=a.home;p.state=a.state='idle';p.elapsed=a.elapsed=0;p.velocity=a.velocity=0;this.ceremony=null;this.event('ready',{call:c.call});
  }
  completeTeamBout(side){
    if(side)this.teamScore[side]++;
    this.teamPoints.player+=this.player.score;this.teamPoints.ai+=this.ai.score;
    this.teamResults.push({bout:this.bout,side:side||'draw',playerPoints:[...this.player.points],aiPoints:[...this.ai.points]});this.event('bout',{side:side||'draw',bout:this.bout});
    if(this.representative){this.end();return;}
    if(this.bout>=this.teamSize){
      if(this.teamScore.player===this.teamScore.ai&&this.teamPoints.player===this.teamPoints.ai){this.representative=true;this.bout='대표전';this.winTarget=1;this.event('representative');}
      else{this.end();return;}
    }else this.bout++;
    this.player.score=0;this.ai.score=0;this.player.points=[];this.ai.points=[];this.pointSequence=[];this.time=this.roundTime;
    this.teamExit=[this.player,this.ai].map(f=>({x:f.x,z:f.z}));
  }
  resetExchange(){
    for(const f of [this.player,this.ai]){f.x=f.home;f.z=0;f.depthVelocity=0;f.state='idle';f.elapsed=0;f.velocity=0;}
    this.pressure=0;this.opening=0;this.aiThink=1.3;this.aiTactic='probe';this.aiTacticTime=.8;this.counterWindow=0;this.aiGuard=0;this.aiEvade=0;
    // TEAM_CHANGE_ENTRY_BEGIN
    if(this.teamExit){
      const exit=this.teamExit;this.teamExit=null;
      this.beginCeremony('시작');this.ceremony.exit=exit;
      this.ceremony.exitDuration=Math.max(1.55,...exit.map((p,i)=>Math.hypot((i===0?-6.6:6.6)-p.x,p.z)/1.7));
      this.ceremony.elapsed=-this.ceremony.exitDuration-.65;
      for(const [i,f] of [this.player,this.ai].entries())Object.assign(f,exit[i]);
    }
    // TEAM_CHANGE_ENTRY_END
  }
  pushAtBoundary(){
    const p=this.player,a=this.ai;
    // 몸받음은 상대를 이미 경계선까지 몰아넣은 뒤에만 성립한다.
    if(p.pushCooldown>0||this.distance>1.58||a.x<4.92||p.state==='attack'||a.state==='attack')return false;
    p.pushCooldown=.72;
    // 몸받음은 상대가 대부분 중심을 지키는 기술이다. 경계 바로 앞에서만
    // 무게 중심이 무너지면 장외가 된다.
    const drive=.18+this.random()*.92;
    const resistance=.44+this.random()*.62;
    p.force+=.72;
    // 힘으로 밀어 장외를 만들려는 과도한 몸받음은 드물게 오히려 반칙.
    if(drive>1.02&&this.random()<.68){this.issuePenalty('player','부당한 힘');return true;}
    if(drive<=resistance){this.event('push',{result:'held'});return true;}
    const next=a.x+drive*.78;
    if(next<=5.4){a.x=next;this.event('push',{result:'yield'});return true;}
    a.x=5.4;
    this.issuePenalty('ai','장외');
    return true;
  }
  issuePenalty(side,reason){
    const offender=side==='player'?this.player:this.ai,recipient=side==='player'?this.ai:this.player;
    offender.warnings++;
    const point=offender.warnings>=2;
    if(point){
      offender.warnings=0;recipient.score++;recipient.points.push('penalty');this.pointSequence.push({side:side==='player'?'ai':'player',zone:'penalty'});
    }
    this.pendingPenalty={side,count:offender.warnings||2,reason,point};
    this.stoppage=1.12;this.event('stoppage',{reason});
  }
  // INSPECTION_BEGIN
  requestInspection(reason='장비 확인'){
    if(this.finished||this.resultCeremony||this.inspection||this.ceremony||this.pointWait>0||this.stoppage>0)return false;
    this.inspection={reason,elapsed:0};
    for(const f of [this.player,this.ai])Object.assign(f,{state:'idle',elapsed:0,velocity:0,depthVelocity:0,clinch:false,contactX:null,contactGap:null});
    this.tsubaFight=false;this.event('stoppage',{reason,inspection:true});return true;
  }
  completeInspection(){
    if(!this.inspection)return false;
    this.inspection=null;this.aiThink=1.3;this.event('ready',{call:'시작'});return true;
  }
  // INSPECTION_END
  considerRoughPlay(dt){
    if(this.practice||this.foulCooldown>0||this.stoppage>0||this.pointWait>0)return;
    const candidates=[['player',this.player],['ai',this.ai]];
    for(const [side,f] of candidates){
      if(f.force>1.05&&this.random()<dt*.10){
        f.force=.18;this.foulCooldown=18+this.random()*16;
        this.issuePenalty(side,'과도한 힘');return;
      }
    }
  }
  advanceStrike(f,isPlayer,dt){
    const wind=strikeWind(f.zone,isPlayer,this.level);
    const stride=(attackTravel(f.elapsed,wind,f.zone)-attackTravel(f.elapsed-dt,wind,f.zone))*(f.counter?1.15:1);
    // Stop the drive at the animated contact distance.  The following phase
    // can then carry the fighter around the opponent without the shinai
    // passing through the torso before the referee's decision.
    const contactFloor=CONTACT_RANGE[f.zone]?.[0]??1.05;
    const available=Math.max(0,this.distance-contactFloor),actual=stride>=0?Math.min(stride,available):stride;
    const other=isPlayer?this.ai:this.player;
    const range=this.distance||1;
    const oldX=f.x,oldZ=f.z;
    f.x=clamp(f.x+actual*(other.x-f.x)/range,-5.4,5.4);
    f.z=clamp(f.z+actual*(other.z-f.z)/range,-3.15,3.15);
    f.velocity=(f.x-oldX)/dt;f.depthVelocity=(f.z-oldZ)/dt;
  }
  attack(zone){
    if(!attacks.includes(zone)||this.finished||this.resultCeremony||this.inspection||this.ceremony||this.pointWait>0||this.stoppage>0||this.forcedRetreat>0) return false;
    // 코등이 싸움에서는 퇴격머리만 빠져나오며 유효타를 낼 수 있다.
    const hikiExit=this.tsubaFight&&zone==='hikiMen';
    if(this.tsubaFight&&!hikiExit)return false;
    // 받아허리는 머리 방어가 판정된 직후뿐 아니라, 머리 공격을 실제로
    // 받아내고 있는 찰나에도 A로 연결된다. 그렇지 않으면 일반 허리가 먼저
    // 발동해 역허리처럼 보이는 문제가 생긴다.
    const receivingMen=this.player.state==='guard'&&this.player.guardStyle===0&&this.ai.state==='attack'&&['men','smallMen','hikiMen'].includes(this.ai.zone);
    const counter=(zone==='do'||zone==='gyakuDo')&&(this.counterWindow>0||receivingMen);
    if(!hikiExit&&!['idle','seme'].includes(this.player.state)&&!(counter&&this.player.state==='guard')) return false;
    if(hikiExit){this.tsubaFight=false;this.clinchTime=0;Object.assign(this.ai,{state:'idle',elapsed:0,clinch:false});}
    if(zone==='hikiDo'||zone==='gyakuDo')this.stance='chudan';
    if(!this.practice) this.prepareDefense(zone,counter);
    Object.assign(this.player,{state:'attack',zone,elapsed:0,resolved:false,contactX:null,contactGap:null,counter,startDistance:this.distance,startX:this.player.x,opponentX:this.ai.x});
    this.counterWindow=0;this.stats.attacks++; this.event('swing',{zone,counter}); return true;
  }
  prepareDefense(zone,counter){
    if(counter) return;
    const ai=DIFFICULTY[this.level] ?? DIFFICULTY[3];
    const pressureBonus=clamp(this.pressure*.34+(this.opening>0?.34:0)+(counter?.55:0),0,.88);
    const guardChance=Math.max(.03,ai.guard-pressureBonus);
    const evadeChance=Math.max(0,ai.evade-pressureBonus*.7);
    if(this.random()<guardChance){this.aiGuard=.72;this.ai.state='guard';this.ai.guardStyle=['men','smallMen','hikiMen'].includes(zone)?0:zone==='kote'?1:2;this.ai.elapsed=0;this.event('ai_guard',{zone});}
    else if(this.random()<evadeChance){this.aiEvade=.46;this.event('ai_evade',{zone});}
  }
  aiAttack(){
    if(this.tsubaFight||this.forcedRetreat>0||this.resultCeremony||this.ceremony||this.pointWait>0)return false;
    const close=this.distance<1.5;
    const pool=close?['hikiMen','hikiDo','kote','do']:['men','smallMen','kote','do','tsuki','gyakuDo'];
    let index=Math.min(pool.length-1,Math.floor(this.random()*pool.length)),zone=pool[index];
    if(zone===this.lastAiZone){index=(index+1)%pool.length;zone=pool[index];}
    this.lastAiZone=zone;
    Object.assign(this.ai,{state:'attack',zone,elapsed:0,resolved:false,contactX:null,contactGap:null,startDistance:Math.min(this.distance,2.4),startX:this.ai.x,opponentX:this.player.x});
    this.event('swing',{zone,player:false});
  }
  step(dt,input={}){
    if(this.finished)return;
    // Bound simulation work after tab suspension. The UI also pauses on visibility loss.
    let remaining=clamp(dt,0,.1);
    while(remaining>0){const slice=Math.min(remaining,1/120);this.tick(slice,input);remaining-=slice;}
  }
  tick(dt,input){
    if(this.finished)return;
    this.clock+=dt;
    if(this.resultCeremony){this.stepResultCeremony(dt);return;}
    if(this.inspection){this.inspection.elapsed+=dt;return;}
    for(const f of [this.player,this.ai])f.impact=Math.max(0,f.impact-dt*3);
    if(this.ceremony){this.stepCeremony(dt);return;}
    if(this.pointWait>0){
      const boutBefore=this.bout;
      this.pointWait-=dt;
      for(const [f,isPlayer] of [[this.player,true],[this.ai,false]]){f.elapsed+=dt;f.velocity=0;if(f.state==='attack')this.advanceStrike(f,isPlayer,dt);}
      if(this.pointWait<=0){
        if(!this.practice&&(this.player.score>=this.winTarget||this.ai.score>=this.winTarget)){
          this.beginResultCeremony(this.player.score>this.ai.score?'player':'ai');return;
        }
        this.resetExchange();
        if(!this.practice&&!this.finished&&this.bout===boutBefore){const tied=this.player.score===this.ai.score&&this.player.score>0;this.event('restart',{call:tied?'승부':'두 판째'});}
      }
      return;
    }
    if(!this.practice&&this.stoppage<=0){this.time=Math.max(0,this.time-dt);if(this.time<=0){if(this.team){if(this.representative){this.time=this.roundTime;}else{const side=this.player.score===this.ai.score?null:this.player.score>this.ai.score?'player':'ai';this.beginResultCeremony(side);}return;}if(this.player.score===this.ai.score){this.extension=true;this.winTarget=this.player.score+1;this.time=this.roundTime;this.resetExchange();this.event('restart',{call:'승부',extension:true});return;}this.beginResultCeremony(this.player.score>this.ai.score?'player':'ai');return;}}
    this.opening=Math.max(0,this.opening-dt);
    this.counterWindow=Math.max(0,this.counterWindow-dt);
    this.aiGuard=Math.max(0,this.aiGuard-dt);this.aiEvade=Math.max(0,this.aiEvade-dt);this.foulCooldown=Math.max(0,this.foulCooldown-dt);
    const p=this.player,a=this.ai;
    for(const f of [p,a]){f.elapsed+=dt;f.velocity=0;f.force=Math.max(0,f.force-dt*.12);}
    p.pushCooldown=Math.max(0,p.pushCooldown-dt);
    if(this.stoppage>0){
      this.stoppage-=dt;p.state='idle';a.state='idle';p.clinch=a.clinch=false;
      p.x+=clamp(p.home-p.x,-dt*5.5,dt*5.5);a.x+=clamp(a.home-a.x,-dt*5.5,dt*5.5);
      if(this.stoppage<=0&&this.pendingPenalty){const penalty=this.pendingPenalty;this.event('hansoku',penalty);this.pendingPenalty=null;if(penalty.point)this.pointWait=2.3;this.event('resume');}
      return;
    }
    if(['idle','guard','seme'].includes(p.state)){
      const next=(input.guard||input.menGuard)?'guard':input.seme?'seme':'idle';
      if(p.state!==next){
        p.state=next;p.elapsed=0;
        if(next==='guard')p.guardStyle=input.menGuard?0:1+(Math.floor(this.clock*11)%2);
        if(next==='seme'){p.semeStyle=Math.floor(this.random()*3);p.irimi=this.random()<.5;p.semeSwitch=.48+this.random()*.42;if(p.irimi)this.event('irimi');}
        else p.irimi=false;
      }
      // A held ArrowUp must replace an existing wrist/do guard immediately.
      // Without this, the visual key changed but the previous guardStyle was
      // still used by the scoring check.
      if(next==='guard'&&input.menGuard)p.guardStyle=0;
      if(p.state==='seme'){p.semeSwitch-=dt;if(p.semeSwitch<=0){p.irimi=this.random()<.48;p.semeStyle=Math.floor(this.random()*3);p.semeSwitch=.48+this.random()*.42;}}
      p.guardTime=p.state==='guard'?p.guardTime+dt:0;
      p.guardHeld=(input.guard||input.menGuard)?.24:Math.max(0,p.guardHeld-dt);
      const move=(input.forward?1:0)-(input.back?1:0),direction=input.back?-1:p.irimi?1:move;
      p.velocity=direction*(p.state==='guard'?.85:p.irimi?1.26:p.state==='seme'?0:2.2);
      p.x=clamp(p.x+p.velocity*dt,-5.4,5.4);
    }
    p.depthVelocity=['idle','guard','seme'].includes(p.state)
      ? ((input.depthNear?1:0)-(input.depthFar?1:0))*1.8 : 0;
    p.z=clamp(p.z+p.depthVelocity*dt,-3.15,3.15);
    a.depthVelocity=0;
    if(input.push&&!p.pushHeld)this.pushAtBoundary();
    p.pushHeld=!!input.push;
    if(this.forcedRetreat>0){
      this.forcedRetreat-=dt;p.clinch=a.clinch=false;p.state='idle';a.state='idle';
      p.x=clamp(p.x-Math.sign(a.x-p.x)*dt*2.0,-5.4,5.4);a.x=clamp(a.x+Math.sign(a.x-p.x)*dt*2.0,-5.4,5.4);
      if(this.forcedRetreat<=0)this.event('separate');return;
    }
    if(this.tsubaFight){
      // Both fighters stay connected, alternately loading weight through the
      // crossed guards.  A short exchange is followed by three clear steps
      // back before either side can attack again.
      const drive=Math.sin(this.clock*10)*.16;
      const closing=Math.min(Math.max(0,(this.distance-1.18)/2),dt*3);
      p.x+=closing;a.x-=closing;
      p.state=a.state='clinch';p.clinch=a.clinch=true;
      p.velocity=drive;a.velocity=-drive;
      p.force+=dt*.16;a.force+=dt*.16;
      p.x=clamp(p.x+drive*dt,-5.4,a.x-1.05);a.x=clamp(a.x-drive*dt,p.x+1.05,5.4);
      this.clinchTime+=dt;
      // 0.45s at the existing two-step pace is roughly three short steps
      // for each fighter, without throwing them back to opposite walls.
      if(this.clinchTime>=1.25){this.tsubaFight=false;this.forcedRetreat=.45;this.clinchTime=0;this.event('tsuba_break');}
      this.considerRoughPlay(dt);
      return;
    }
    if(p.state==='seme'&&this.distance<=3.15&&a.state!=='attack'){
      this.pressure=clamp(this.pressure+dt*(p.irimi?.96:.58),0,1);
      if(this.pressure>=1){this.opening=1.7;this.pressure=.18;this.event('opening');}
    }else this.pressure=Math.max(0,this.pressure-dt*.12);
    if(p.state==='seme'&&this.distance<1.55)p.force+=dt*.08;
    if(a.state==='attack'&&this.distance<1.55)a.force+=dt*.05;
    const clinched=this.distance<1.32&&p.state!=='attack'&&a.state!=='attack';
    p.clinch=a.clinch=clinched;
    if(clinched){this.clinchTime+=dt;if(this.clinchTime>=this.clinchLimit){this.forcedRetreat=.58;this.clinchTime=0;this.clinchLimit=1.9+this.random()*.8;this.event('clinch_break');}}else this.clinchTime=0;
    if(a.state==='guard'&&this.aiGuard<=0){a.state='idle';a.elapsed=0;}
    if(a.state==='idle'&&!this.practice&&this.aiThink<10){
      this.aiTacticTime-=dt;
      if(this.aiTacticTime<=0){
        const roll=this.random(),retreat=clamp(.34-this.level*.026,.07,.31),guardEnd=retreat+clamp(.16+this.level*.012,.17,.28),probeEnd=guardEnd+clamp(.32-this.level*.014,.17,.31);
        this.aiTactic=roll<retreat?'retreat':roll<guardEnd?'guard':roll<probeEnd?'probe':'pressure';
        this.aiTacticTime=.45+this.random()*1.15;
        if(this.aiTactic==='guard'){this.aiGuard=.34+this.random()*.42;a.state='guard';a.elapsed=0;}
      }
      const depthTarget=clamp(p.z+(this.aiTactic==='pressure'?.65:this.aiTactic==='retreat'?-.65:0),-3.15,3.15);
      a.depthVelocity=clamp((depthTarget-a.z)*2,-1.35,1.35);
      a.z=clamp(a.z+a.depthVelocity*dt,-3.15,3.15);
      const target=this.aiTactic==='retreat'?2.9:this.aiTactic==='pressure'?1.76:2.25;
      const delta=this.distance-target;
      const pace=.72+this.level*.035,speed=delta>.12?-pace:delta<-.18?pace*.88:Math.sin(this.clock*2.1)*(.14+this.level*.009);
      a.velocity=speed*Math.sign(a.x-p.x);a.x=clamp(a.x+a.velocity*dt,-5.4,5.4);
      this.aiThink-=dt;
      if(this.aiThink<=0&&this.distance<2.55&&this.opening===0&&this.aiTactic!=='retreat'&&this.random()<clamp(.50+this.level*.045,.54,.94)){this.aiAttack();this.event('warning',{zone:a.zone});}
    }
    // Judge the exchange together before either fighter can score or start a pass.
    if(p.state==='attack'&&a.state==='attack'&&!p.resolved&&!a.resolved
      &&isPassingCut(p.zone)&&isPassingCut(a.zone)&&p.startDistance<=2.55&&a.startDistance<=2.55){
      const playerTime=strikeWind(p.zone,true,this.level)-p.elapsed;
      const aiTime=strikeWind(a.zone,false,this.level)-a.elapsed;
      if(Math.min(playerTime,aiTime)<=0&&Math.abs(playerTime-aiTime)<=.06&&this.engageTsuba(2.35))return;
    }
    for(const [f,other,isPlayer] of [[p,a,true],[a,p,false]]){
      const wind=strikeWind(f.zone,isPlayer,this.level);
      if(f.state==='attack'){
        if(f.elapsed<=dt*1.1&&this.distance<1.62)f.force+=.22;
        this.advanceStrike(f,isPlayer,dt);
        if(!f.resolved&&f.elapsed>=wind){f.resolved=true;this.resolve(f,other,isPlayer);if(this.pointWait>0)return;}
        const recovery=isPassingCut(f.zone)&&f.contactX!=null?.85:TIMING.recovery;
        if(f.elapsed>wind+recovery){f.state='idle';f.elapsed=0;if(!isPlayer)this.aiThink=(DIFFICULTY[this.level]?.attackDelay ?? 1)+this.random()*.8;}
      }else if(f.state==='hit'&&f.elapsed>.48){f.state='idle';f.elapsed=0;}
    }
    const gap=this.distance;
    if(gap<1.05){
      const dx=gap>1e-6?(a.x-p.x)/gap:1;
      const dz=gap>1e-6?(a.z-p.z)/gap:0;
      const correction=(1.05-gap)/2;
      p.x=clamp(p.x-dx*correction,-5.4,5.4);
      a.x=clamp(a.x+dx*correction,-5.4,5.4);
      p.z=clamp(p.z-dz*correction,-3.15,3.15);
      a.z=clamp(a.z+dz*correction,-3.15,3.15);
    }
    this.considerRoughPlay(dt);
  }
  resolve(f,other,isPlayer){
    const zone=f.zone;
    const [near,far]=CONTACT_RANGE[zone]??[1.25,2.65];
    const startingReach=zone==='men'?2.55:zone==='tsuki'?2.45:2.4;
    const closeEnough=this.distance>=near&&this.distance<=far;
    const reachable=(f.counter?this.distance>=1.045&&this.distance<=2.65:closeEnough)&&f.startDistance<=startingReach;
    if(!reachable){this.event('miss',{player:isPlayer,zone,reason:zone==='tsuki'&&this.distance<near?'찌름은 한 걸음 거리에서 목선을 노리세요.':'죽도가 닿기에는 거리가 맞지 않습니다.'});return;}
    if(isPlayer&&this.aiEvade>0){this.aiEvade=0;this.event('evaded',{zone});return;}
    const guardStyle=other.guardStyle;
    const guarded=guardStyle===0?['men','smallMen','hikiMen'].includes(zone):guardStyle===1?zone==='kote':['do','hikiDo','gyakuDo'].includes(zone);
    const defending=other.state==='guard'||other.guardHeld>0;
    if(defending&&guarded){
      this.stats.blocks++;other.impact=.4;this.opening=other.guardTime<.32?1.4:.8;
      if(!isPlayer)this.counterWindow=zone==='men'?this.opening:0;
      this.event('block',{perfect:other.guardTime<.32,zone,counterReady:zone==='men'});return;
    }
    if(defending){
      // 완전히 맞지 않은 방어라도 죽도가 닿아 궤적을 흘릴 수 있다.
      // 즉, 머리 방어 중 허리를 맞아도 항상 즉시 유효타가 나진 않는다.
      const shiftFamily=guardStyle===1||guardStyle===2;
      const partialBlock=shiftFamily&&['kote','do','hikiDo','gyakuDo'].includes(zone)?.62:guardStyle===0?.46:.52;
      if(this.random()<partialBlock){
        this.stats.blocks++;other.impact=.22;this.event('contact',{player:isPlayer,zone,reason:'방어가 죽도 궤적을 흘렸습니다.'});return;
      }
    }
    if(isPlayer&&!f.counter&&other.state==='attack'&&other.elapsed<.22&&this.opening<=0&&!this.practice){
      this.event('parried',{zone});return;
    }
    // 닿았다고 자동 유효타는 아니다. 중심·압박·반격 여부가 부족하면
    // 접촉으로 끝나므로 초급 대련도 몇 번의 공방을 거치게 된다.
    const centre=this.distance>=1.38&&this.distance<=2.35?.10:0;
    const baseQuality=f.counter?.90:this.opening>0?.76:(isPlayer?.54:(.31+this.level*.034));
    // Tsuki is deliberately scarce, but it can score cleanly at the correct
    // distance instead of being structurally unable to earn an ippon.
    const tsuki=zone==='tsuki';
    const quality=clamp(baseQuality+centre+(isPlayer?this.pressure*.14:0)-(tsuki?.49:0),tsuki?.08:.18,.92);
    const scoringChance=isPlayer&&!this.practice?quality*.5:quality;
    if(this.random()>scoringChance){
      other.impact=.16;this.event('contact',{player:isPlayer,zone,reason:'타격은 닿았지만 기검체일치가 부족합니다.'});return;
    }
    if(isPassingCut(zone)){f.contactX=f.x;f.contactGap=this.distance;}
    if(isPlayer)this.stats.contacts++;
    f.score++;f.points.push(zone);this.pointSequence.push({side:isPlayer?'player':'ai',zone});if(isPlayer)this.stats.valid++;
    const wristTarget=zone==='kote'&&other.state==='attack'&&['men','smallMen'].includes(other.zone)
      ? {zone:other.zone,elapsed:other.elapsed,x:other.x}:null;
    other.state='hit';other.elapsed=0;other.impact=1;
    this.counterWindow=0;this.pointWait=2.3;this.event('point',{player:isPlayer,zone,score:f.score,counter:!!f.counter,impact:'강타',startX:f.startX,opponentX:f.opponentX,contactDepth:f.z,opponentDepth:other.z,wristTarget});
  }
  // RESULT_CEREMONY_BEGIN
  beginResultCeremony(side){
    if(this.resultCeremony)return;
    this.resultCeremony=createResultCeremony(this,side);this.stance='chudan';this.pointWait=0;this.tsubaFight=false;this.forcedRetreat=0;
    for(const f of [this.player,this.ai])Object.assign(f,{state:'entry',elapsed:0,velocity:0,depthVelocity:0,clinch:false,contactX:null,contactGap:null});
    this.event('result_align',{side});
  }
  stepResultCeremony(dt){
    const c=this.resultCeremony;c.elapsed+=dt;[c.stage,c.stageTime]=resultStage(c);
    if(c.stage==='done'){
      this.resultCeremony=null;
      if(c.team){if(c.continues)for(const f of [this.player,this.ai]){delete f.faceTarget;delete f.teamWaiting;}this.completeTeamBout(c.side);if(!this.finished)this.resetExchange();}else this.end();
      return;
    }
    [this.player,this.ai].forEach((f,i)=>Object.assign(f,resultFighter(c,i)));
    if(c.stage==='declare'&&!c.announced){c.announced=true;this.event('victory',{side:c.side,team:c.team});}
  }
  // RESULT_CEREMONY_END
  end(){this.finished=true;const p=this.team?this.teamScore.player:this.player.score,a=this.team?this.teamScore.ai:this.ai.score;this.winner=p===a?'draw':p>a?'player':'ai';this.event('end',{winner:this.winner});}
}
