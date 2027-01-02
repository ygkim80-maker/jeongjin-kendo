import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createOfficialRig} from './official-rig.js';
import {characterIdentity,identityGeometry,addGlasses} from './character-identities.js';
let asset;
export async function installTexturedOfficials(dojo){
  asset??=new GLTFLoader().loadAsync('/models/candidates/mint-official-static.glb');
  const gltf=await asset;let source;gltf.scene.traverse(o=>{if(o.isMesh)source=o;});
  if(!source)throw new Error('심판 인물 모델 메시가 없습니다.');
  const officials=[];
  for(const [i,flags] of dojo.referees.entries()){
    const identity=characterIdentity(i===1?1:-1,i,'official');
    const castSource=new T.Mesh(identityGeometry(source.geometry,identity),source.material);
    const parent=flags.red.parent,rig=createOfficialRig(castSource);rig.mesh.position.y=-rig.sole;
    if(identity.glasses)addGlasses(rig.mesh);
    for(const child of parent.children)if(child!==flags.red&&child!==flags.white)child.visible=false;
    for(const arm of [flags.red,flags.white]){
      arm.position.x=Math.sign(arm.position.x)*.22;arm.position.y=.54-rig.sole;
      for(const child of arm.children){child.visible=child.name==='referee-flag-pole'||child.name==='referee-flag-cloth';if(child.visible)child.position.y-=.145;}
    }
    parent.add(rig.mesh);
    rig.mesh.material.roughness=.82;rig.mesh.material.metalness=0;
    rig.mesh.material.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 officialPosition;').replace('#include <begin_vertex>','#include <begin_vertex>\nofficialPosition=position;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 officialPosition;').replace('#include <map_fragment>',`#include <map_fragment>
        vec3 p=officialPosition;
        float front=smoothstep(-.14,-.04,p.z);
        float tie=(1.0-smoothstep(.022,.043,abs(p.x)))*smoothstep(.06,.10,p.y)*(1.0-smoothstep(.57,.62,p.y))*front;
        float blue=step(diffuseColor.r*1.12,diffuseColor.b);
        tie*=max(blue,1.0-smoothstep(.015,.025,abs(p.x)));
        float lanyard=blue*front*smoothstep(.05,.14,p.y)*(1.0-smoothstep(.57,.62,p.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.72,.68),lanyard*.9);
        float badge=(1.0-smoothstep(.085,.105,abs(p.x)))*smoothstep(.12,.15,p.y)*(1.0-smoothstep(.28,.31,p.y))*front;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.72,.68),badge);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.025,.043),tie);
        float hair=smoothstep(.89,.92,p.y);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*${i===2?'1.25':i===0?'.58':'.78'},hair*.65);
        ${i===2?'float hairLuma=dot(diffuseColor.rgb,vec3(.299,.587,.114));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(hairLuma*.95,hairLuma,hairLuma*.98),hair*.82);':''}
        float head=smoothstep(.63,.68,p.y);float luma=dot(diffuseColor.rgb,vec3(.299,.587,.114));
        diffuseColor.rgb=mix(diffuseColor.rgb,${identity.gray?'vec3(.24,.25,.25)':'vec3(.025,.026,.03)'},head*max(smoothstep(.89,.92,p.y),smoothstep(.10,.14,abs(p.x))*(1.0-smoothstep(.04,.12,p.z))*smoothstep(.79,.86,p.y))*.85);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(${identity.tint.join(',')}),head);
      `);
    };
    rig.mesh.material.customProgramCacheKey=()=>`official-${i}`;
    officials.push({rig,flags,parent});
  }
  return {source,update(){
    for(const {rig,flags,parent} of officials){
      parent.updateMatrixWorld(true);
      const arms=[flags.red,flags.white].sort((a,b)=>a.position.x-b.position.x);
      const targets=arms.map(arm=>rig.mesh.worldToLocal(arm.localToWorld(new T.Vector3(Math.sign(arm.position.x)*.024,-.640,.035))));
      const inverse=rig.mesh.getWorldQuaternion(new T.Quaternion()).invert();
      const rotations=arms.map(arm=>inverse.clone().multiply(arm.getWorldQuaternion(new T.Quaternion())));
      rig.update(targets,rotations,parent.userData.gait);
    }
  }};
}
