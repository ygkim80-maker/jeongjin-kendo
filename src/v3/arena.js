import {waitingRoster,SIDE_WAITING_X,SIDE_WAITING_Z} from './team-waiting.js';
import * as T from 'three';
import {spectatorReaction} from './competition-presentation.js';
import {buildArenaScoreboards} from './arena-scoreboards.js';
const material=(color,roughness=.8)=>new T.MeshStandardMaterial({color,roughness});
export function buildCompetitionArena(scene,renderer,woodTexture){
  scene.background=new T.Color('#25333e');scene.fog=new T.Fog('#25333e',23,48);
  const timber=material('#76604a'),navy=material('#132a3b'),wall=material('#bfc6c4'),metal=material('#313c43',.45),ivory=material('#f0eee0'),lane=material('#294e70');
  const box=(w,h,d,m,x=0,y=0,z=0)=>{const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);return mesh;};
  const floor=new T.MeshPhysicalMaterial({color:'#e9d2a7',roughness:.45,clearcoat:.24,clearcoatRoughness:.5});
  floor.map=woodTexture();floor.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());floor.map.repeat.set(14,5);
  box(28,.15,25,floor,0,-.075,0);
  for(const x of [-7.04,7.04])box(1,.006,9.08,lane,x,.003,0);
  for(const z of [-4.04,4.04])box(15.08,.006,1,lane,0,.003,z);
  for(const x of [-6.5,6.5])box(.075,.008,7,ivory,x,.007,0);
  for(const z of [-3.5,3.5])box(13,.008,.075,ivory,0,.007,z);
  box(.48,.008,.035,ivory,0,.008,0);box(.035,.008,.48,ivory,0,.008,0);
  for(const x of [-2.15,2.15])box(.035,.008,.4,ivory,x,.008,0);
  box(28,7,.25,wall,0,3.5,-11.5);
  for(const x of [-13.8,13.8])box(.25,7,25,wall,x,3.5,0);
  box(25,1.1,.15,navy,0,.55,-11.27);
  // Timber acoustic slats and the recessed charcoal centre wall frame the court.
  box(9.4,3,.20,navy,0,4.15,-11.24);
  for(let x=-12.6;x<13;x+=.44)if(Math.abs(x)>4.8)box(.10,4.3,.12,timber,x,3.7,-11.2);
  const glow=new T.MeshBasicMaterial({color:'#f5e5c5'});
  for(const x of [-12,-8,-4,0,4,8,12]){
    box(.13,.25,22,metal,x,6.7,0).castShadow=false;
    box(.10,.035,15,glow,x,6.54,-.5).castShadow=false;
  }
  for(const z of [-8,0,8])box(27,.22,.14,metal,0,6.7,z).castShadow=false;
  const text=(title,subtitle,width,height,color,bg)=>{
    const c=document.createElement('canvas');c.width=1536;c.height=384;const ctx=c.getContext('2d');
    ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='600 122px "Malgun Gothic",sans-serif';const size=Math.min(122,122*1400/Math.max(1,ctx.measureText(title).width));ctx.font=`600 ${size}px "Malgun Gothic",sans-serif`;ctx.fillText(title,768,145);ctx.font='31px sans-serif';ctx.fillText(subtitle,768,282);
    const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    const m=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:texture}));scene.add(m);return m;
  };
  text('World Kendo Championships','2027 WKC',9,2.05,'#eee5d1','#132a3b').position.set(0,4.05,-11.09);
  const scoreboards=buildArenaScoreboards(scene);
  // Low bleachers and repeated seats add depth without a heavy crowd simulation.
  const seatMaterial=material('#314c60'),seatGeometry=new T.BoxGeometry(.48,.10,.44),backGeometry=new T.BoxGeometry(.48,.43,.07);
  const stands=new T.Group();stands.name='arena-stands';scene.add(stands);
  const seats=new T.InstancedMesh(seatGeometry,seatMaterial,100),backs=new T.InstancedMesh(backGeometry,seatMaterial,100),matrix=new T.Matrix4();
  const audienceMaterial=material('#ffffff');
  const jackets=new T.InstancedMesh(new T.SphereGeometry(1,10,8),audienceMaterial,100);
  const faces=new T.InstancedMesh(new T.SphereGeometry(1,10,8),audienceMaterial,100);
  const hair=new T.InstancedMesh(new T.SphereGeometry(1,10,6,0,Math.PI*2,0,1.48),audienceMaterial,100);
  const shirts=['#63564d','#30465a','#767a6a','#9b8a74','#69454c'];
  const skin=['#ae8062','#d1a686','#805642','#bd9275'];
  const hairColors=['#2c2521','#332b25','#4d4038','#77706a'];
  let audienceCount=0;
  const audience=[];
  function placePersonPart(part,index,x,y,z,sx,sy,sz,color){
    matrix.makeScale(sx,sy,sz).setPosition(x,y,z);
    part.setMatrixAt(index,matrix);part.setColorAt(index,new T.Color(color));
  }
  let index=0;
  for(let row=0;row<5;row++)for(let col=0;col<22;col++){
    if(col===5||col===16)continue;
    const x=(col-10.5)*.86,y=.50+row*.46,z=-6.5-row*.96;
    const color=new T.Color((row+Math.floor(col/5))%2?'#aec9d9':'#d3dce3');
    matrix.makeTranslation(x,y,z);seats.setMatrixAt(index,matrix);matrix.makeTranslation(x,y+.22,z-.20);backs.setMatrixAt(index,matrix);
    seats.setColorAt(index,color);backs.setColorAt(index,color);index++;
    if((row*31+col*13)%11<3)continue;
    const variant=row*19+col*7, height=.88+(variant%7)*.04;
    const px=x+((variant%5)-2)*.025;
    audience.push({px,y,z,height,variant});
    placePersonPart(jackets,audienceCount,px,y+.27*height,z+.01,.205,.264*height,.126,shirts[variant%shirts.length]);
    placePersonPart(faces,audienceCount,px,y+.57*height,z+.052,.094,.118*height,.092,skin[variant%skin.length]);
    placePersonPart(hair,audienceCount,px,y+.60*height,z+.044,.101,.103*height,.096,hairColors[variant%hairColors.length]);
    audienceCount++;
  }
  seats.receiveShadow=backs.receiveShadow=true;stands.add(seats,backs);
  for(const part of [jackets,faces,hair]){
    part.count=audienceCount;
    part.receiveShadow=true;
    stands.add(part);
  }
  for(let row=0;row<5;row++){
    const z=-6.65-row*.96,y=row*.46;
    // Leave real openings for the stairs, so risers and treads never
    // share a face with the spectator platform.
    const segments=[[-9.5,-5.12],[-4.34,4.34],[5.12,9.5]];
    for(const [left,right] of segments){
      box(right-left,y+.42,.96,navy,(left+right)/2,(y+.42)/2,z);
    }
    for(const x of [-4.73,4.73]){
      box(.78,.13,.48,wall,x,y+.28,z+.24);
      box(.78,.12,.48,wall,x,y+.36,z-.24);
      box(.045,.83,.045,metal,x+.40,y+.78,z+.22);
    }
  }
  for(const x of [-4.33,5.13]){
    const rail=box(.045,.045,4.32,metal,x,2.08,-8.35);
    rail.rotation.x=.447;
  }
  for(const x of [-11.2,11.2]){
    box(2.3,2.75,.22,metal,x,1.375,-11.30);
    box(1.84,2.30,.07,navy,x,1.15,-11.16);
    box(.70,.16,.05,glow,x,2.9,-11.15).castShadow=false;
  }
  // Officials' desk, barrier and an equipment station outside the match boundary.
  box(3.5,.09,.70,timber,0,.80,-5.38);for(const x of [-1.5,1.5])box(.08,.76,.54,metal,x,.38,-5.38);
  text('경기 운영본부','COMPETITION CONTROL',3.2,.55,'#e8e5d7','#132a3b').position.set(0,.49,-4.99);
  const banner=text('2027 WKC','World Kendo Championships',1.2,.30,'#d0c4a7','#294e70');banner.rotation.x=-Math.PI/2;banner.position.set(0,.012,4.05);
  // Waiting competitors stand clear of the boundary. Coaches have their
  // own marked square in front of the spectator stands.
  const teammates=[];
  for(const side of [-1,1]){
    const cx=side*2.9,cz=-5.3;
    box(1.2,.009,1.2,lane,cx,.005,cz);
    for(const dx of [-.6,.6])box(.025,.01,1.2,ivory,cx+dx,.01,cz);
    for(const dz of [-.6,.6])box(1.2,.01,.025,ivory,cx,.01,cz+dz);
  }
  for(const side of [-1,1])for(let i=0;i<3;i++){
    const root=new T.Group();root.name='standing-team-reserve';root.position.set(side*(3.7+i*.70),0,-5.85);scene.add(root);
    const body=new T.Group();root.add(body);
    teammates.push({root,body,arms:[],side,index:i,rosterSlot:i});
  }
  for(const side of [-1,1])for(const coach of [true,false]){
    const root=new T.Group();root.name=coach?'kneeling-team-coach':'standing-warmup-kendoka';root.position.set(side*(coach?2.9:SIDE_WAITING_X),0,coach?-5.3:SIDE_WAITING_Z);root.rotation.y=coach?0:-side*Math.PI/2;scene.add(root);
    const body=new T.Group();root.add(body);teammates.push({root,body,arms:[],side,index:coach?0:4,rosterSlot:4,coach,sideWaiting:!coach});
  }
  let clock=0,pointAge=99,lastPoint=null,winningSide=0,refresh=0;
  return {teammates,update(match,dt,names){
    scoreboards.update(match,names);
    if(dt<=0)return;
    clock+=dt;pointAge+=dt;refresh+=dt;
    const key=`${match.bout}:${match.player.score}:${match.ai.score}`;
    if(match.pointWait>0&&key!==lastPoint){
      pointAge=0;winningSide=match.player.state==='hit'?1:-1;
    }
    lastPoint=key;
    const exchange=(match.player.x+match.ai.x)/2;
    for(const person of teammates){
      const {root,body,arms,side,index}=person;
      const roster=waitingRoster(match);
      if(person.sideWaiting){person.rosterSlot=roster.next;person.armored=true;root.visible=roster.next!==null&&!match.ceremony?.exit;}
      else if(person.coach)root.visible=true;
      else{person.rosterSlot=roster.rear[index];person.armored=index===0;root.visible=person.rosterSlot!==undefined;}
      const reaction=side===winningSide?spectatorReaction(pointAge,index):0;
      body.rotation.x=(person.coach?-.018:0)-.025*reaction+Math.sin(clock*.7+index*1.7)*.004;
      const target=Math.atan2(exchange-root.position.x,-root.position.z),delta=target-root.rotation.y;
      root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*.8));
    }
    if(refresh<1/24)return;
    refresh=0;
    audience.forEach(({px,y,z,height,variant},i)=>{
      const reaction=spectatorReaction(pointAge,i)*(variant%4===0?.065:.018);
      const lean=Math.sin(clock*(.35+(variant%3)*.1)+variant)*.012+reaction;
      const headX=T.MathUtils.clamp((exchange-px)*.003,-.025,.025);
      matrix.makeScale(.205,.264*height,.126).setPosition(px,y+.27*height,z+.01+lean);
      jackets.setMatrixAt(i,matrix);
      matrix.makeScale(.094,.118*height,.092).setPosition(px+headX,y+.57*height,z+.052+lean*2);
      faces.setMatrixAt(i,matrix);
      matrix.makeScale(.101,.103*height,.096).setPosition(px+headX,y+.60*height,z+.044+lean*2);
      hair.setMatrixAt(i,matrix);
    });
    for(const part of [jackets,faces,hair])part.instanceMatrix.needsUpdate=true;
  }};
}
