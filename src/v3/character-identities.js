import * as T from 'three';
const profiles=[
  {height:.96,width:1.08,depth:1.06,face:1.07,length:.97,jaw:.90,nose:.38,eyes:.62,hair:.72,tint:[1,.98,.94]},
  {height:1.04,width:.95,depth:.96,face:1.00,length:.99,jaw:.84,nose:.48,eyes:.72,hair:1.10,tint:[.96,.98,1]},
  {height:1.00,width:1.02,depth:1.04,face:1.02,length:1.00,jaw:.88,nose:.35,eyes:.65,hair:.88,tint:[1,1,.97]},
  {height:1.06,width:1.06,depth:1.08,face:1.06,length:.98,jaw:.94,nose:.50,eyes:.59,hair:.64,tint:[.96,.94,.91]},
  {height:.98,width:.94,depth:.98,face:.96,length:.96,jaw:.85,nose:.41,eyes:.76,hair:1.18,tint:[1,.97,.95]},
  {height:1.02,width:1.10,depth:1.10,face:1.05,length:.98,jaw:.96,nose:.37,eyes:.68,hair:.94,tint:[.98,.96,.94]},
];
// Fictional Korean/Japanese cast. Individual traits vary independently of
// nationality; this is a character art preset, not an ethnicity classifier.
export function characterIdentity(side,slot=0,role='athlete'){
  const index=((Math.trunc(slot)+(side===1?2:0))%profiles.length+profiles.length)%profiles.length;
  return {...profiles[index],id:`${side===1?'JPN':'KOR'}-${role}-${slot}`,nation:side===1?'JPN':'KOR',role,
    glasses:role==='coach'||role==='official'&&slot===1,gray:role==='coach'&&side===1||role==='official'&&slot===2};
}
export function identityGeometry(geometry,identity){
  const g=geometry.clone(),p=g.getAttribute('position');
  for(let i=0;i<p.count;i++){
    let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    if(y<.63)continue;
    const weight=T.MathUtils.smoothstep(y,.63,.70),jaw=1-T.MathUtils.smoothstep(y,.71,.81);
    x*=1+weight*((identity.face-1)+(identity.jaw-1)*jaw);
    const eye=Math.exp(-(((y-.821)/.025)**2))*T.MathUtils.smoothstep(Math.abs(x),.015,.035)*(1-T.MathUtils.smoothstep(Math.abs(x),.08,.105));
    y=.79+(y-.79)*(1+(identity.length-1)*weight);
    y+=(y-.821)*(identity.eyes-1)*eye;
    const front=T.MathUtils.smoothstep(z,-.02,.025),eyeBand=Math.exp(-(((y-.821)/.038)**2))*front;
    x*=1+eyeBand*.09;
    // Reduce the source's deep brow/bridge projection without flattening the face.
    if(y>.80&&y<.89)z-=eyeBand*.014;
    if(y>.69&&y<.78)x*=1+weight*.045;
    if(Math.abs(x)<.037&&z>.025&&y>.745&&y<.845)z=.025+(z-.025)*identity.nose;
    if(y>.90)y=.90+(y-.90)*identity.hair;
    p.setXYZ(i,x,y,z);
  }
  g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
}
export function identityMaterial(source,identity,{uniform=false,white=false}={}){
  const m=source.clone();m.roughness=.87;m.metalness=0;
  m.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 castPosition;').replace('#include <begin_vertex>','#include <begin_vertex>\ncastPosition=position;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 castPosition;').replace('#include <map_fragment>',`#include <map_fragment>
      vec3 cp=castPosition;
      float head=smoothstep(.63,.68,cp.y);
      float luma=dot(diffuseColor.rgb,vec3(.299,.587,.114));
      vec3 hairColor=${identity.gray?'vec3(.24,.25,.25)':'vec3(.025,.026,.029)'};
      float scalp=max(smoothstep(.89,.92,cp.y),smoothstep(.10,.14,abs(cp.x))*(1.0-smoothstep(.04,.12,cp.z))*smoothstep(.79,.86,cp.y));
      float dark=head*scalp;
      float brow=smoothstep(.825,.845,cp.y)*(1.0-smoothstep(.87,.885,cp.y))*smoothstep(.01,.04,cp.z)*(1.0-smoothstep(.11,.14,abs(cp.x)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.23,.18),brow*(1.0-smoothstep(.18,.35,luma))*.45);
      diffuseColor.rgb=mix(diffuseColor.rgb,hairColor,dark*.86);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(${identity.tint.join(',')}),head*(1.0-dark));
      ${uniform?`float neutral=(1.0-smoothstep(.08,.16,abs(diffuseColor.r-diffuseColor.g)))*(1.0-smoothstep(.08,.16,abs(diffuseColor.g-diffuseColor.b)));
      float collar=smoothstep(.59,.63,cp.y)*(1.0-smoothstep(.69,.73,cp.y))*max(smoothstep(.07,.11,abs(cp.x)),1.0-smoothstep(-.07,-.03,cp.z));
      float cloth=neutral*smoothstep(.12,.30,luma)*max(1.0-head,collar);
      float tie=step(diffuseColor.r*1.12,diffuseColor.b)*(1.0-head);
      vec3 fabric=${white?'vec3(.78,.78,.72)':'vec3(.025,.047,.085)'}*(.64+luma*.40);
      diffuseColor.rgb=mix(diffuseColor.rgb,fabric,max(cloth,tie));`:''}
    `);
  };
  m.customProgramCacheKey=()=>`cast-${identity.id}-${uniform}-${white}`;return m;
}
export function addGlasses(parent){
  const material=new T.MeshStandardMaterial({color:'#34363a',metalness:.55,roughness:.4});
  for(const x of [-.043,.043]){const ring=new T.Mesh(new T.TorusGeometry(.029,.002,5,18),material);ring.position.set(x,.817,.059);parent.add(ring);}
  const bridge=new T.Mesh(new T.CylinderGeometry(.002,.002,.028,6),material);bridge.rotation.z=Math.PI/2;bridge.position.set(0,.817,.06);parent.add(bridge);
}
