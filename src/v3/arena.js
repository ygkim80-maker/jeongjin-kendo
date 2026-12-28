import * as T from 'three';
import {spectatorReaction} from './competition-presentation.js';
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
  box(9.4,3,.20,navy,0,4.8,-11.24);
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
  text('World Kendo Championships','2027 WKC',9,2.05,'#eee5d1','#132a3b').position.set(0,4.7,-11.09);
  for(const x of [-8.3,8.3])text('2027 WKC','World Kendo Championships',3.2,.8,'#263c4b','#e5e5d9').position.set(x,1,-6.35);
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
  box(2.5,.09,.6,timber,9,.48,-3.5);for(const x of [8.05,9.95])box(.07,.45,.45,metal,x,.23,-3.5);
  const bamboo=material('#b99a62');for(let i=0;i<5;i++){const s=new T.Mesh(new T.CylinderGeometry(.018,.018,1.65,10),bamboo);s.position.set(8.55+i*.18,1.32,-3.6);s.rotation.z=-.12;scene.add(s);}
  const banner=text('2027 WKC','World Kendo Championships',1.2,.30,'#d0c4a7','#294e70');banner.rotation.x=-Math.PI/2;banner.position.set(0,.012,4.05);
  // Court-side teammates are seated outside the safety strip, in addition
  // to the raised public seats. Shared geometry keeps this lightweight.
  const teamCloth=material('#172b40'),benchSkin=material('#bc9477'),benchHair=material('#282623');
  const sphere=new T.SphereGeometry(1,10,8),limb=new T.CylinderGeometry(.042,.034,.29,8);
  const teammates=[];
  for(const side of [-1,1]){
    box(3.05,.08,.40,timber,side*4.73,.36,-5.55);
    for(const offset of [-1.2,1.2])box(.07,.32,.32,metal,side*4.73+offset,.16,-5.55);
  }
  const part=(parent,geometry,m,x,y,z,sx=1,sy=1,sz=1)=>{
    const mesh=new T.Mesh(geometry,m);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);parent.add(mesh);return mesh;
  };
  for(const side of [-1,1])for(let i=0;i<6;i++){
    const root=new T.Group();root.name='team-bench-supporter';root.position.set(side*(3.5+i*.49),0,-5.55);scene.add(root);
    const body=new T.Group();root.add(body);
    part(body,sphere,teamCloth,0,.61,0,.17,.25,.11);
    part(body,sphere,benchSkin,0,.96,.02,.086,.11,.084);
    part(body,sphere,benchHair,0,1.01,0,.091,.073,.088);
    for(const sign of [-1,1]){
      part(body,sphere,teamCloth,sign*.10,.35,.15,.082,.075,.22);
      part(body,sphere,teamCloth,sign*.10,.19,.30,.063,.19,.07);
      part(body,sphere,benchSkin,sign*.10,.035,.35,.055,.032,.12);
    }
    const arms=[];
    for(const sign of [-1,1]){
      const arm=new T.Group();arm.position.set(sign*.165,.76,0);body.add(arm);
      part(arm,limb,teamCloth,0,-.145,0);
      part(arm,sphere,benchSkin,0,-.31,.025,.037,.051,.035);arms.push(arm);
    }
    teammates.push({root,body,arms,side,index:i});
  }
  let clock=0,pointAge=99,lastPoint=null,winningSide=0,refresh=0;
  return {update(match,dt){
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
      const reaction=side===winningSide?spectatorReaction(pointAge,index):0;
      body.rotation.x=-.045-.09*reaction+Math.sin(clock*.7+index*1.7)*.012;
      root.rotation.y=T.MathUtils.clamp(Math.atan2(exchange-root.position.x,5.55),-.45,.45);
      arms[0].rotation.z=-.10-(index%3===0?reaction*1.5:reaction*.25);
      arms[1].rotation.x=-.20-reaction*(index%2?.35:.8);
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
