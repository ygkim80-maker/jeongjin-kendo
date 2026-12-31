import {WAITING_HAND,WAITING_BLADE,CARRY_ARM,GREETING_ARM} from './team-waiting.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createGameRig} from './game-rig.js';
import {GroundedKendoFeet} from './grounded-feet.js';
import {RELEASE_VERSION} from './release.js';
import {installTexturedOfficials} from './textured-officials.js';
import {installBenchAthletes} from './bench-athletes.js';

let asset;
function clothColor(material,white){
  material.roughness=.82;material.metalness=0;
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 kendokaBindPosition;').replace('#include <begin_vertex>','#include <begin_vertex>\nkendokaBindPosition=position;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 kendokaBindPosition;').replace('#include <map_fragment>',`#include <map_fragment>
      vec3 kp=kendokaBindPosition;
      float skirt=(1.0-smoothstep(-.14,-.05,kp.y))*smoothstep(-.89,-.85,kp.y);
      float sleeve=smoothstep(.10,.23,abs(kp.x))*(1.0-smoothstep(.37,.49,kp.y))*smoothstep(-.02,.08,kp.y);
      float shirt=smoothstep(.23,.32,kp.y)*(1.0-smoothstep(.39,.48,kp.y));
      float cloth=clamp(max(skirt,max(sleeve,shirt)),0.0,1.0);
      float glove=smoothstep(.16,.21,kp.z)*(1.0-smoothstep(.15,.22,abs(kp.x+.02)))*(1.0-smoothstep(.27,.33,kp.y));
      cloth*=1.0-glove;
      float weave=clamp(dot(diffuseColor.rgb,vec3(.299,.587,.114))*2.3,.0,1.0);
      vec3 uniformColor=${white?'vec3(.67,.66,.59) * (.72+weave*.28)':'vec3(.023,.044,.085) * (.55+weave*.9)'};
      diffuseColor.rgb=mix(diffuseColor.rgb,uniformColor,cloth);
    `);
  };
  material.customProgramCacheKey=()=>white?'kendoka-white-1':'kendoka-navy-1';
}

export async function installGameCharacters(dojo){
  asset??=new GLTFLoader().loadAsync('/models/candidates/mint-kendo-static.glb');
  const gltf=await asset;let source;gltf.scene.traverse(o=>{if(o.isMesh)source=o;});
  if(!source)throw new Error('검도 선수 모델에 메시가 없습니다.');
  const adapters=[];
  function attach(fighter){
    const rig=createGameRig(source,{white:fighter.side==='white'}),group=new T.Group();group.name='remodel-kendoka';group.position.set(.04,-rig.sole,.10);group.add(rig.mesh);
    clothColor(rig.mesh.material,fighter.side==='white');
    // Reuse the name material, not the old model's floating name plane.
    // Hidden helpers still supply the complete weapon/action targets.
    for(const child of fighter.body.children)if(child!==fighter.shinai)child.visible=false;
    fighter.body.add(group);
    const ribbon=new T.Mesh(new T.PlaneGeometry(.035,.30),new T.MeshStandardMaterial({color:fighter.side==='blue'?'#b92b35':'#f1ece0',side:T.DoubleSide,roughness:.85}));
    ribbon.position.set(.06,.55,-.22);ribbon.castShadow=true;rig.mesh.add(ribbon);
    const panel=new T.Mesh(new T.PlaneGeometry(.155,.24),new T.MeshStandardMaterial({color:'#0c1117',roughness:.9}));panel.position.set(-.04,-.065,.125);rig.mesh.add(panel);
    const name=new T.Mesh(new T.PlaneGeometry(.125,.215),fighter.nameMaterial);name.position.set(-.04,-.065,.130);rig.mesh.add(name);
    const tareMaterial=new T.MeshPhysicalMaterial({color:'#0d141d',roughness:.56,clearcoat:.18,side:T.DoubleSide});
    for(const sign of [-1,1]){
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([sign*.08,.025,.09,sign*.22,.025,.04,sign*.245,-.18,.11,sign*.09,-.17,.15],3));g.setIndex(sign>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]);g.computeVertexNormals();const flap=new T.Mesh(g,tareMaterial);flap.castShadow=true;rig.mesh.add(flap);
    }
    adapters.push({fighter,rig,group,white:fighter.side==='white',feet:new GroundedKendoFeet()});
  }
  for(const fighter of [dojo.player,dojo.ai])attach(fighter);
  const officials=await installTexturedOfficials(dojo);
  const waitingTeam=installBenchAthletes(dojo.arena?.teammates??[],source,officials.source,clothColor);
  const badge=document.getElementById('release-version');if(badge)badge.textContent=`정진 v${RELEASE_VERSION}`;
  const uniformSelect=document.getElementById('opponent-uniform');
  function update(dt){
    for(const fighter of dojo.reserves??[])if(fighter.root.visible&&!adapters.some(a=>a.fighter===fighter))attach(fighter);
    const white=uniformSelect?.value!=='navy';
    for(const opponent of adapters.filter(a=>a.fighter.side==='white'))if(opponent.white!==white){
      opponent.white=white;
      clothColor(opponent.rig.mesh.material,white);
      opponent.rig.mesh.material.needsUpdate=true;
    }
    dojo.scene.updateMatrixWorld(true);
    officials.update();
    waitingTeam.update(dt);
    for(const {fighter:f,rig,feet:ground} of adapters){
      if(!f.root.visible)continue;
      let hand=rig.mesh.worldToLocal(f.body.localToWorld(f.pose.hand.clone()));
      let tip=rig.mesh.worldToLocal(f.body.localToWorld(f.pose.tip.clone()));
      let wrists=null;
      if(f.frameState?.teamWaiting){
        const amount=f.frameState.teamWaitingWeight??1;
        hand.lerp(new T.Vector3(...WAITING_HAND),amount);const direction=tip.clone().sub(hand).normalize().lerp(new T.Vector3(...WAITING_BLADE).normalize(),amount).normalize();tip.copy(hand).addScaledVector(direction,1.13);
        const right=new T.Vector3(-.23,-.06,.09),g=f.frameState.teamGreeting??0;
        if(g>0){const target=f.frameState.greetingTarget;const toward=new T.Vector3(target.x,1.25,target.z);rig.mesh.worldToLocal(toward);right.lerp(toward,g);const shoulder=rig.arms[GREETING_ARM].s,delta=right.clone().sub(shoulder),reach=rig.arms[GREETING_ARM].lengths.reduce((a,b)=>a+b,0);if(delta.length()>reach)right.copy(shoulder).addScaledVector(delta.normalize(),reach);}
        const amountRight=1-(f.frameState.teamWaitingWeight??1),normalLeft=hand.clone().addScaledVector(tip.clone().sub(hand).normalize(),.19);right.lerp(hand,amountRight);wrists=[];wrists[GREETING_ARM]=right;wrists[CARRY_ARM]=hand.clone().lerp(normalLeft,amountRight);
      }
      const blade=tip.clone().sub(hand);
      if(!wrists)rig.constrainGrip(hand,blade.clone().normalize());
      tip.copy(hand).add(blade);
      f.shinai.position.copy(f.body.worldToLocal(rig.mesh.localToWorld(hand.clone())));
      const visualTip=f.body.worldToLocal(rig.mesh.localToWorld(tip.clone()));f.shinai.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),visualTip.sub(f.shinai.position).normalize());
      const feet=ground.update(f.root,f.frameState||{state:'idle',elapsed:0},f.frameWind||.24,dt).map(p=>rig.mesh.worldToLocal(p));
      const inverse=rig.mesh.getWorldQuaternion(new T.Quaternion()).invert();
      const footRotation=inverse.multiply(f.root.getWorldQuaternion(new T.Quaternion()));
      rig.update({hand,tip,feet,wrists,footRotation,lowerRotation:f.body.quaternion.clone().invert(),headRotation:f.head.quaternion});
    }
  }
  return {update,adapters};
}
