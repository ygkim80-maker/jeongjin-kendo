import {COUNTRIES,Tournament,teamOrder,roundName} from './competition.js';
import './competition.css';

export function installCompetitionUI({match,startBout,setNames}){
  const $=id=>document.getElementById(id),el=(tag,text,cls)=>{const node=document.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node;};
  const options=el('div',null,'competition-options'),format=el('select'),country=el('select'),size=el('select');
  format.id='competition-format';country.id='competition-country';size.id='start-team-size';
  function choice(label,input,values){const field=el('label',label,'rule-choice');for(const [value,text] of values){const o=el('option',text);o.value=value;input.append(o);}field.append(input);options.append(field);return field;}
  choice('대회 방식',format,[['bout','단일 대련'],['tournament','토너먼트 · 8개국']]);
  const countryField=choice('참가 국가',country,COUNTRIES.map(c=>[c.id,`${c.name} · ${c.id}`]));
  const sizeField=choice('단체전 인원',size,[['3','3인 승부'],['5','5인 승부']]);
  const order=el('p',null,'competition-order');options.append(order);
  const bracketButton=el('button','대진표 보기','secondary');bracketButton.type='button';options.append(bracketButton);
  document.querySelector('.intro-actions').before(options);
  const hud=el('button',null,'quiet competition-hud');hud.type='button';hud.hidden=true;document.querySelector('header').append(hud);
  const nextButton=el('button',null,'primary');nextButton.type='button';nextButton.hidden=true;document.querySelector('.pause-card').append(nextButton);
  const teamResults=el('ol',null,'team-result-list');
  teamResults.hidden=true;
  $('result-detail').after(teamResults);
  const dialog=el('dialog',null,'competition-bracket');dialog.setAttribute('aria-label','국가별 토너먼트 대진표');
  const close=el('button','닫기 ×','quiet close');close.type='button';close.onclick=()=>dialog.close();dialog.append(close);dialog.addEventListener('keydown',e=>e.stopPropagation());
  const heading=el('h2','2027 WKC · 토너먼트'),description=el('p'),grid=el('div',null,'bracket-grid');dialog.append(heading,description,grid);document.body.append(dialog);
  let tournament=null,active=false,tieBreak=false,team=false,teamSize=3,wasPaused=false;
  const helpItems=[...document.querySelectorAll('#help li')],defenseHelp=helpItems.find(li=>li.textContent.includes('1 또는 Shift'));
  if(defenseHelp)defenseHelp.innerHTML='<b>1</b>은 경계선 근처 몸받음, <b>Shift</b>는 손목·허리 방어, <b>E / R</b>은 중단·상단입니다.';
  helpItems.at(-1)?.append(document.createTextNode(' F1은 첫 인트로 화면으로 돌아갑니다.'));
  let saved={};try{saved=JSON.parse(localStorage.getItem('jeongjin-competition-settings')||'{}');}catch{}
  format.value=saved.format==='tournament'?'tournament':'bout';country.value=COUNTRIES.some(c=>c.id===saved.country)?saved.country:'KOR';size.value=$('team-size').value;
  function save(){localStorage.setItem('jeongjin-competition-settings',JSON.stringify({format:format.value,country:country.value}));}
  function setup(){const isTeam=$('start-match-mode').value==='team';countryField.hidden=format.value!=='tournament';sizeField.hidden=!isTeam;order.hidden=!isTeam;order.textContent=teamOrder(size.value).join(' · ');bracketButton.hidden=format.value!=='tournament';$('start-match-mode').querySelector('option[value="team"]').textContent=`단체전 · ${size.value}인 승부`;}
  function syncSize(){size.value=$('team-size').value;setup();}
  function saveTeamChoice(){let settings={};try{settings=JSON.parse(localStorage.getItem('jeongjin-settings')||'{}');}catch{}settings.teamSize=Number(size.value);settings.matchMode=$('start-match-mode').value;localStorage.setItem('jeongjin-settings',JSON.stringify(settings));}
  size.onchange=()=>{$('team-size').value=size.value;setup();saveTeamChoice();};format.onchange=()=>{setup();save();};country.onchange=save;
  $('start-match-mode').addEventListener('change',()=>{setup();saveTeamChoice();});$('team-size').addEventListener('change',syncSize);$('settings-save').addEventListener('click',syncSize);setup();
  function renderBracket(){
    grid.replaceChildren();description.textContent=tournament?`${team?`${teamSize}인 단체전`:'개인전'} · ${COUNTRIES.find(c=>c.id===tournament.playerId).name} 참가${tournament.champion?` · 우승 ${tournament.champion.name}`:''}`:'참가 국가를 고르고 도장에 들어가면 대진이 추첨됩니다.';
    if(!tournament)return;
    for(let index=0;index<3;index++){const matches=tournament.rounds[index]||Array(4/2**index).fill(null),column=el('section');column.append(el('h3',roundName(index)));for(const m of matches){const card=el('div',null,'bracket-match');if(!m){card.append(el('p','진출국 대기'));column.append(card);continue;}for(const [i,c] of [m.a,m.b].entries()){const line=el('p',`${c.name} (${c.id})${m.score?` · ${m.score[i]}`:''}`);if(m.winner?.id===c.id)line.className='bracket-winner';if(c.id===tournament.playerId)line.dataset.player='true';card.append(line);}card.append(el('small',m.winner?`${m.winner.name} 진출${m.automatic?' · 자동 진행':''}`:'경기 대기'));column.append(card);}grid.append(column);}
  }
  function showBracket(){renderBracket();wasPaused=!!document.querySelector('#pause-overlay:not(.hidden)');if(active&&!match.finished&&!wasPaused)document.getElementById('pause').click();dialog.showModal();}
  dialog.addEventListener('close',()=>{if(active&&!match.finished&&!wasPaused)$('resume').click();});bracketButton.onclick=hud.onclick=showBracket;
  function syncNames(){
    if(!active||!tournament)return;
    const p=COUNTRIES.find(c=>c.id===tournament.playerId),a=tournament.opponent,slot=match.team?(match.representative?'대표':teamOrder(teamSize)[Math.min(Number(match.bout)||1,teamSize)-1]):null;
    setNames(`${p.name}${slot?` · ${slot}`:''}`,`${a.name}${slot?` · ${slot}`:''}`);
  }
  function decorate(){teamResults.hidden=true;if(!active)return;syncNames();const title=`${roundName(tournament.round)} · ${team?`${teamSize}인 단체전`:'개인전'}${tieBreak?' · 연장전':''}`;hud.textContent=`2027 WKC · ${title} · 대진표`;hud.hidden=false;$('match-title').textContent=title;if(tieBreak&&!team)match.winTarget=1;nextButton.hidden=true;}
  function leave(){active=false;nextButton.hidden=true;hud.hidden=true;teamResults.hidden=true;}
  function begin(){
    if(format.value!=='tournament')return false;
    team=$('start-match-mode').value==='team';teamSize=Number(size.value);$('team-size').value=size.value;
    tournament=new Tournament(country.value);active=true;tieBreak=false;startBout();return true;
  }
  function finish(winner){
    teamResults.replaceChildren();
    teamResults.hidden=!match.team;
    if(match.team){
      for(const bout of match.teamResults){
        const role=bout.bout==='대표전'?'대표전':teamOrder(match.teamSize)[bout.bout-1];
        const result={player:'남색 승',ai:'흰색 승',draw:'무승부'}[bout.side];
        teamResults.append(el('li',`${role} · ${bout.playerPoints.length} : ${bout.aiPoints.length} · ${result}`));
      }
    }
    if(!active)return;
    const score=match.team?[match.teamScore.player,match.teamScore.ai]:[match.player.score,match.ai.score],completedRound=roundName(tournament.round),result=tournament.record(winner,score);renderBracket();
    if(result.draw){tieBreak=true;$('pause-title').textContent=`${completedRound} · 동점`;$('result-detail').textContent='토너먼트는 승자가 필요합니다. 연장 재대결로 진출국을 결정합니다.';nextButton.textContent='연장 재대결';nextButton.hidden=false;return;}
    tieBreak=false;
    if(result.next){$('pause-title').textContent=`${completedRound} 승리 · ${roundName(tournament.round)} 진출`;$('result-detail').textContent=`다음 상대: ${tournament.opponent.name}`;nextButton.textContent=`${roundName(tournament.round)} 시작`;nextButton.hidden=false;}
    else{$('pause-title').textContent=result.eliminated?`${completedRound} 탈락`:'2027 WKC · 우승';$('result-detail').textContent=`우승국: ${result.champion.name} · 대진표에서 전체 결과를 확인할 수 있습니다.`;nextButton.hidden=true;}
    hud.textContent=`2027 WKC · ${result.champion?'대회 결과':'대진표'}`;
  }
  nextButton.onclick=()=>startBout();
  return {begin,leave,decorate,syncNames,finish};
}
