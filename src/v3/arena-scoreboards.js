import * as T from 'three';
import {teamResultText,scoreRecords} from '../team-score.js';
export function scoreboardState(match,names=['남색','흰색']){
  const seconds=Math.max(0,Math.ceil(match.time??0));
  const order=match.teamSize===5?['선봉','2위','중견','부장','주장']:['선봉','중견','주장'];
  return {names,scores:match.team?[match.teamScore.player,match.teamScore.ai]:[match.player.score,match.ai.score],
    scoreText:match.team?[teamResultText(match,'player'),teamResultText(match,'ai')]:[String(match.player.score),String(match.ai.score)],
    current:[match.player.score,match.ai.score],records:[scoreRecords(match.player.points,match.pointSequence,'player'),scoreRecords(match.ai.points,match.pointSequence,'ai')],
    clock:match.practice?'연습':`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`,
    round:match.team?`단체전 · ${match.representative?'대표전':order[Number(match.bout)-1]??''}`:match.extension?'개인전 · 연장':'개인전',
    summary:match.team?`승수 (총득점) · 현재 대결 ${match.player.score} : ${match.ai.score}`:'2027 WORLD KENDO CHAMPIONSHIPS',
    status:match.resultCeremony?(match.resultCeremony.stage==='declare'?(match.resultCeremony.side==='player'?'남색 승리':match.resultCeremony.side==='ai'?'흰색 승리':'무승부'):'종료 · 정렬/퇴장'):match.finished?'경기 종료':match.inspection?`중지 · ${match.inspection.reason}`:match.ceremony?'선수 교대 · 입장':match.pointWait>0?'한 판':'경기 진행',
    point:match.pointWait>0?(match.player.state==='hit'?1:0):-1};
}
export function buildArenaScoreboards(scene){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=384;
  const ctx=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const screen=new T.MeshBasicMaterial({map:texture,toneMapped:false});
  const casing=new T.MeshStandardMaterial({color:'#101a23',roughness:.6});
  for(const x of [-8.3,8.3]){
    const root=new T.Group();root.name='two-sided-live-scoreboard';root.position.set(x,0,-5.85);scene.add(root);
    const frame=new T.Mesh(new T.BoxGeometry(3.4,1.34,.18),casing);frame.position.y=1.48;root.add(frame);
    for(const direction of [-1,1]){
      const face=new T.Mesh(new T.PlaneGeometry(3.2,1.2),screen);face.name=direction===1?'court-scoreboard':'spectator-scoreboard';
      face.position.set(0,1.48,direction*.101);face.rotation.y=direction===1?0:Math.PI;root.add(face);
    }
    for(const offset of [-1.1,1.1]){
      const leg=new T.Mesh(new T.BoxGeometry(.065,.82,.065),casing);leg.position.set(offset,.41,0);root.add(leg);
      const base=new T.Mesh(new T.BoxGeometry(.45,.05,.55),casing);base.position.set(offset,.025,0);root.add(base);
    }
  }
  let previous='';
  return {update(match,names){
    const s=scoreboardState(match,names),key=JSON.stringify(s);if(key===previous)return;previous=key;
    ctx.fillStyle='#08131d';ctx.fillRect(0,0,1024,384);ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#a7b6c5';ctx.font='600 26px sans-serif';ctx.fillText('2027 WKC',125,34);ctx.fillText(s.round,780,34);
    ctx.fillStyle='#f0ddb0';ctx.font='600 49px monospace';ctx.fillText(s.clock,512,43);
    for(let i=0;i<2;i++){
      const x=i?774:250;
      ctx.fillStyle=s.point===i?'#213d48':'#102332';ctx.fillRect(i?533:21,88,470,205);
      ctx.fillStyle=i?'#ecece4':'#e19785';ctx.font='600 33px "Malgun Gothic",sans-serif';
      const name=s.names[i]??(i?'흰색':'남색');ctx.fillText(name.length>12?name.slice(0,11)+'…':name,x,121,440);
      ctx.fillStyle='#f3f4e7';ctx.font=`700 ${match.team?91:123}px sans-serif`;ctx.fillText(s.scoreText[i],x,207);
      for(const [j,record] of s.records[i].entries()){
        const px=x-28+(j*56);ctx.font='600 33px "Malgun Gothic",sans-serif';ctx.fillStyle='#eee7d4';ctx.fillText(record.symbol,px,274);
        if(record.first){ctx.strokeStyle='#d87e66';ctx.lineWidth=3;ctx.beginPath();ctx.arc(px,274,22,0,Math.PI*2);ctx.stroke();}
      }
    }
    ctx.fillStyle='#bdc9d3';ctx.font='25px "Malgun Gothic",sans-serif';ctx.fillText(s.summary,512,323);
    ctx.fillStyle='#e6b96b';ctx.font='23px sans-serif';ctx.fillText(`경고 ${'△'.repeat(match.player.warnings??0)}`,150,361);ctx.fillText(`경고 ${'△'.repeat(match.ai.warnings??0)}`,874,361);
    ctx.fillStyle='#849ba9';ctx.font='22px "Malgun Gothic",sans-serif';ctx.fillText(s.status,512,361);texture.needsUpdate=true;
  }};
}
