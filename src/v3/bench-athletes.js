import * as T from 'three';
import {createGameRig} from './game-rig.js';
import {createOfficialRig} from './official-rig.js';
const V=(x,y,z)=>new T.Vector3(x,y,z);

// Static seated figures share baked geometry; the twelve team members do
// not add twelve per-frame skeleton solvers to the mobile game.
export function seatedPoint(p,sole){
  if(p.y>=-.12)return p;
  const t=T.MathUtils.clamp((-.12-p.y)/(-.12-sole),0,1);
  const knee=.56;
  p.y=t<knee?-.12-.06*t/knee:-.18-.31*(t-knee)/(1-knee);
  p.z+=t<knee?.40*t/knee:.40-.06*(t-knee)/(1-knee);
  return p;
}
function bake(mesh,sole){
  const g=mesh.geometry.clone(),positions=g.getAttribute('position'),p=new T.Vector3();
  g.setAttribute('benchBindPosition',positions.clone());
  for(let i=0;i<positions.count;i++){p.fromBufferAttribute(positions,i);mesh.applyBoneTransform(i,p);seatedPoint(p,sole);positions.setXYZ(i,p.x,p.y,p.z);}
  g.deleteAttribute('skinIndex');g.deleteAttribute('skinWeight');g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
}
export function installBenchAthletes(people,source,officialSource,colorCloth){
  let headGeometry=officialSource.geometry.clone();const hp=headGeometry.getAttribute('position'),headIndices=[];
  const index=headGeometry.index;
  for(let i=0;i<index.count;i+=3){const tri=[index.getX(i),index.getX(i+1),index.getX(i+2)];if(tri.every(v=>hp.getY(v)>.59))headIndices.push(...tri);}
  headGeometry.setIndex(headIndices);headGeometry.translate(0,-.17,0);
  headGeometry=headGeometry.toNonIndexed();headGeometry.computeBoundingBox();
  const headMaterial=officialSource.material.clone();headMaterial.roughness=.85;
  const templates=[false,true].map(white=>{
    const rig=createGameRig(source,{white});colorCloth(rig.mesh.material,white);
    const compile=rig.mesh.material.onBeforeCompile;
    rig.mesh.material.onBeforeCompile=shader=>{compile(shader);shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 benchBindPosition;').replace('kendokaBindPosition=position;','kendokaBindPosition=benchBindPosition;');};
    rig.mesh.material.customProgramCacheKey=()=>white?'seated-white-bind-1':'seated-navy-bind-1';
    const hand=V(-.10,-.03,.23),direction=V(1,.03,.02).normalize();rig.constrainGrip(hand,direction);
    rig.update({hand,tip:hand.clone().addScaledVector(direction,1.13),feet:rig.legs.map(l=>l.a.clone())});
    let body=bake(rig.mesh,rig.sole);const bp=body.getAttribute('position'),kept=[];
    for(let i=0;i<body.index.count;i+=3){const tri=[0,1,2].map(j=>body.index.getX(i+j));if(tri.every(v=>bp.getY(v)<.42))kept.push(...tri);}
    body.setIndex(kept);body=body.toNonIndexed();body.computeVertexNormals();body.computeBoundingBox();
    const group=new T.Group();group.name='seated-kendoka';
    group.add(new T.Mesh(body,rig.mesh.material),new T.Mesh(bake(rig.hakama,rig.sole),rig.hakama.material),new T.Mesh(headGeometry,headMaterial));
    return group;
  });
  const coachRig=createOfficialRig(officialSource);
  coachRig.update([V(-.17,.05,.29),V(.17,.05,.29)],[new T.Quaternion(),new T.Quaternion()]);
  const coachMaterial=officialSource.material.clone();coachMaterial.roughness=.9;
  coachMaterial.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float neutral=(1.0-smoothstep(.08,.16,abs(diffuseColor.r-diffuseColor.g)))*(1.0-smoothstep(.08,.16,abs(diffuseColor.g-diffuseColor.b)));
      float bright=smoothstep(.35,.65,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.065,.095),neutral*bright);
    `);
  };
  const coach=new T.Mesh(bake(coachRig.mesh,coachRig.sole),coachMaterial);coach.name='seated-team-coach';
  for(const person of people){
    person.body.clear();person.arms=[];
    const model=person.coach?coach.clone():templates[person.side===1?1:0].clone(true);
    const scale=(person.coach?1.13:1.276)*(.98+(person.index%3)*.015);
    model.position.set(.04,.49*scale,.02);model.scale.setScalar(scale);
    model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});
    person.body.add(model);person.detailed=true;
  }
}
