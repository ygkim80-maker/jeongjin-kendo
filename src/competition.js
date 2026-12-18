export const COUNTRIES=[
  {id:'KOR',name:'대한민국'},{id:'JPN',name:'일본'},{id:'FRA',name:'프랑스'},{id:'BRA',name:'브라질'},
  {id:'GER',name:'독일'},{id:'USA',name:'미국'},{id:'ITA',name:'이탈리아'},{id:'TPE',name:'대만'},
];
export const teamOrder=size=>Number(size)===5?['선봉','2위','중견','부장','주장']:['선봉','중견','주장'];
export const roundName=index=>['8강','4강','결승'][index]||'대회 종료';

// Game-format eight-nation knockout, not an official WKC draw or rulebook.
export class Tournament{
  constructor(playerId,{countries=COUNTRIES,random=Math.random}={}){
    if(countries.length!==8||new Set(countries.map(c=>c.id)).size!==8||!countries.some(c=>c.id===playerId))throw new Error('8개의 서로 다른 국가와 참가 국가가 필요합니다.');
    this.playerId=playerId;this.random=random;this.round=0;this.champion=null;this.eliminated=false;
    const seeded=countries.map(c=>({...c}));
    for(let i=seeded.length-1;i>0;i--){const j=Math.min(i,Math.floor(random()*(i+1)));[seeded[i],seeded[j]]=[seeded[j],seeded[i]];}
    this.rounds=[this.pair(seeded)];this.prepare();
  }
  pair(entrants){return Array.from({length:entrants.length/2},(_,i)=>({a:entrants[i*2],b:entrants[i*2+1],winner:null,score:null,automatic:false}));}
  get current(){return this.rounds[this.round].find(m=>m.a.id===this.playerId||m.b.id===this.playerId);}
  get opponent(){const m=this.current;return m.a.id===this.playerId?m.b:m.a;}
  prepare(){for(const m of this.rounds[this.round])if(m.a.id!==this.playerId&&m.b.id!==this.playerId)this.simulate(m);}
  simulate(m){m.winner=this.random()<.5?m.a:m.b;m.automatic=true;}
  record(result,score){
    if(this.champion||this.eliminated)throw new Error('이미 종료된 대회입니다.');
    if(!['player','ai','draw'].includes(result))throw new Error('경기 결과가 올바르지 않습니다.');
    if(result==='draw')return {draw:true};
    const m=this.current;m.winner=result==='player'?(m.a.id===this.playerId?m.a:m.b):this.opponent;
    m.score=m.a.id===this.playerId?[...score]:[score[1],score[0]];
    this.eliminated=result!=='player';
    let winners=this.rounds[this.round].map(m=>m.winner);
    if(winners.some(w=>!w))throw new Error('다음 라운드 진출국이 확정되지 않았습니다.');
    while(winners.length>1){
      const next=this.pair(winners);this.rounds.push(next);
      if(!this.eliminated){this.round++;this.prepare();return {next:true};}
      next.forEach(m=>this.simulate(m));winners=next.map(m=>m.winner);
    }
    this.champion=winners[0];return {champion:this.champion,eliminated:this.eliminated};
  }
}
