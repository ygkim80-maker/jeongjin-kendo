import * as T from 'three';
const profiles=[
  {height:.96,width:1.08,depth:1.06,face:1.07,length:.97,jaw:1.10,nose:.78,eyes:.88,hair:.72,tint:[1,.98,.94]},
  {height:1.04,width:.95,depth:.96,face:.94,length:1.06,jaw:.94,nose:.88,eyes:1.02,hair:1.10,tint:[.96,.98,1]},
  {height:1.00,width:1.02,depth:1.04,face:1.02,length:1.00,jaw:.98,nose:.72,eyes:.93,hair:.88,tint:[1,1,.97]},
  {height:1.06,width:1.06,depth:1.08,face:1.08,length:1.03,jaw:1.06,nose:.90,eyes:.84,hair:.64,tint:[.96,.94,.91]},
  {height:.98,width:.94,depth:.98,face:.96,length:.96,jaw:.91,nose:.81,eyes:1.04,hair:1.18,tint:[1,.97,.95]},
  {height:1.02,width:1.10,depth:1.10,face:1.05,length:1.02,jaw:1.12,nose:.75,eyes:.96,hair:.94,tint:[.98,.96,.94]},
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
    if(Math.abs(x)<.037&&z>.10&&y>.745&&y<.845)z=.10+(z-.10)*identity.nose;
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
      float dark=(1.0-smoothstep(.17,.31,luma))*head;
      diffuseColor.rgb=mix(diffuseColor.rgb,hairColor,dark*.86);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(${identity.tint.join(',')}),head*(1.0-dark));
      ${uniform?`float neutral=(1.0-smoothstep(.08,.16,abs(diffuseColor.r-diffuseColor.g)))*(1.0-smoothstep(.08,.16,abs(diffuseColor.g-diffuseColor.b)));
      float cloth=neutral*smoothstep(.30,.58,luma)*(1.0-head);
      float tie=step(diffuseColor.r*1.12,diffuseColor.b)*(1.0-head);
      vec3 fabric=${white?'vec3(.78,.78,.72)':'vec3(.025,.047,.085)'}*(.64+luma*.40);
      diffuseColor.rgb=mix(diffuseColor.rgb,fabric,max(cloth,tie));`:''}
    `);
  };
  m.customProgramCacheKey=()=>`cast-${identity.id}-${uniform}-${white}`;return m;
}
export function addGlasses(parent){
  const material=new T.MeshStandardMaterial({color:'#34363a',metalness:.55,roughness:.4});
  for(const x of [-.043,.043]){const ring=new T.Mesh(new T.TorusGeometry(.029,.002,5,18),material);ring.position.set(x,.817,.139);parent.add(ring);}
  const bridge=new T.Mesh(new T.CylinderGeometry(.002,.002,.028,6),material);bridge.rotation.z=Math.PI/2;bridge.position.set(0,.817,.14);parent.add(bridge);
}
