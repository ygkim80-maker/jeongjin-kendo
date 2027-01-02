import {waitingArmPose} from './waiting-arm-pose.js';
import {WAITING_HAND,WAITING_BLADE} from './team-waiting.js';
import * as T from 'three';
import {createGameRig} from './game-rig.js';
import {createOfficialRig} from './official-rig.js';
import {characterIdentity,identityGeometry,identityMaterial,addGlasses} from './character-identities.js';
import {applyUniform,attachCompetitorRibbon} from './competitor-identity.js';
const V=(x,y,z)=>new T.Vector3(x,y,z);

function subset(geometry,keep){
  const g=geometry.clone(),p=g.getAttribute('position'),indices=[];
  for(let i=0;i<g.index.count;i+=3){const tri=[0,1,2].map(j=>g.index.getX(i+j));if(keep(tri.map(v=>V(p.getX(v),p.getY(v),p.getZ(v)))))indices.push(...tri);}
  g.setIndex(indices);const result=g.toNonIndexed();result.computeBoundingBox();result.computeBoundingSphere();return result;
}
function bake(mesh,transform=p=>p){
  const g=mesh.geometry.clone(),p=g.getAttribute('position'),v=new T.Vector3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);mesh.applyBoneTransform(i,v);transform(v,i);p.setXYZ(i,v.x,v.y,v.z);}
  g.deleteAttribute('skinIndex');g.deleteAttribute('skinWeight');g.computeVertexNormals();
  const result=g.index?g.toNonIndexed():g;result.computeBoundingBox();result.computeBoundingSphere();return result;
}
export function kneelingPoint(p,sole){
  if(p.y>=-.12)return p;
  const t=T.MathUtils.clamp((-.12-p.y)/(-.12-sole),0,1),k=.55;
  p.y=t<k?-.12-.37*t/k:-.49+.035*(t-k)/(1-k);
  p.z+=t<k?.31*t/k:.31-.48*(t-k)/(1-k);return p;
}
function shinai(){
  const root=new T.Group(),bamboo=new T.MeshStandardMaterial({color:'#bd9d67',roughness:.65}),leather=new T.MeshStandardMaterial({color:'#d7cdb0',roughness:.85});
  const stick=new T.Mesh(new T.CylinderGeometry(.014,.019,1.13,10),bamboo);stick.position.y=.565;root.add(stick);
  const grip=new T.Mesh(new T.CylinderGeometry(.023,.023,.27,10),leather);grip.position.y=.06;root.add(grip);
  const guard=new T.Mesh(new T.CylinderGeometry(.06,.06,.014,14),new T.MeshStandardMaterial({color:'#695335'}));guard.position.y=.21;root.add(guard);
  const cap=new T.Mesh(new T.CylinderGeometry(.017,.017,.045,10),leather);cap.position.y=1.11;root.add(cap);return root;
}
export function installBenchAthletes(people,source,officialSource,configureCloth=()=>{},uniformWhite=side=>side===1){
  const clothRig=createGameRig(source),clothGeometry=bake(clothRig.hakama);
  // The official-source torso has a higher waist than the armored source.
  // Overlap the hakama waistband with it instead of exposing old trouser panels.
  const cp=clothGeometry.getAttribute('position');for(let i=0;i<cp.count;i++)cp.setY(i,cp.getY(i)+.14*T.MathUtils.smoothstep(cp.getY(i),-.30,.02));clothGeometry.computeVertexNormals();
  const feetGeometry=subset(source.geometry,tri=>tri.every(p=>p.y<-.87));
  const animated=[];
  for(const person of people){
    const white=!person.coach&&uniformWhite(person.side);
    const identity=characterIdentity(person.side,person.rosterSlot??person.index,person.coach?'coach':'athlete');
    const actorSource=new T.Mesh(identityGeometry(officialSource.geometry,identity),officialSource.material);
    const rig=createOfficialRig(actorSource),model=new T.Group();model.name=person.coach?'kneeling-team-coach':'standing-waiting-kendoka';
    const material=identityMaterial(officialSource.material,identity,{uniform:true,white:white});
    const hand=person.coach?V(-.16,-.055,.27):V(...WAITING_HAND),direction=V(...WAITING_BLADE).normalize();
    rig.setUniform(white);
    const pose=waitingArmPose(!!person.coach);
    rig.update(pose.targets,[new T.Quaternion(),new T.Quaternion()],undefined,pose);
    if(person.coach){
      model.add(new T.Mesh(bake(rig.mesh,(p,i)=>rig.mesh.geometry.getAttribute('position').getY(i)<-.20?kneelingPoint(p,rig.sole):p),material));
      for(const surface of rig.surfaces){const copy=new T.Mesh(surface.geometry.clone(),surface.material);copy.position.copy(surface.position);copy.quaternion.copy(surface.quaternion);copy.scale.copy(surface.scale);model.add(copy);}
      model.position.y=.49*1.13;model.scale.set(1.13*identity.width,1.13,1.13*identity.depth);
    }else{
      const upper=subset(rig.mesh.geometry,tri=>tri.every(p=>p.y>.02||Math.abs(p.x)>.23));rig.mesh.geometry=upper;rig.mesh.material=material;model.add(rig.mesh);
      const cloth=new T.Mesh(clothGeometry,new T.MeshStandardMaterial({color:white?'#dcdcd3':'#172a43',roughness:.94,side:T.DoubleSide}));model.add(cloth);
      model.add(new T.Mesh(feetGeometry,source.material));
      model.position.y=-clothRig.sole*1.21*identity.height;
      model.scale.set(1.21*identity.width,1.21*identity.height,1.21*identity.depth);
      const weapon=shinai();weapon.name='laid-down-shinai';weapon.position.set(.48,clothRig.sole+.070,.18);weapon.rotation.x=Math.PI/2;model.add(weapon);
      const lapel=new T.Mesh(new T.PlaneGeometry(.045,.36),new T.MeshStandardMaterial({color:white?'#bfc1b8':'#0c1b30',roughness:.9,side:T.DoubleSide}));lapel.position.set(.025,.36,.145);lapel.rotation.z=-.30;model.add(lapel);
      const armored=new T.Group();armored.name='fully-equipped-waiting-kendoka';
      const armorRig=createGameRig(source,{white});applyUniform(armorRig,white,configureCloth);attachCompetitorRibbon(armorRig,person.side);armored.add(armorRig.mesh);
      armored.scale.copy(model.scale);armored.position.copy(model.position);
      const armorWeapon=shinai();armorWeapon.position.copy(hand);armorWeapon.quaternion.setFromUnitVectors(V(0,1,0),direction);armored.add(armorWeapon);const armorGround=weapon.clone();armored.add(armorGround);
      armorRig.update({hand,tip:hand.clone().addScaledVector(direction,1.13),wrists:[V(-.23,-.06,.09),hand],feet:armorRig.legs.map(l=>l.a.clone())});
      model.userData.armored=armored;
      animated.push({person,human:model,armored,weapon,armorWeapon,armorGround,rig,armorRig,cloth,lapel,identity,white});
    }
    if(identity.glasses)addGlasses(model);
    person.body.clear();person.body.add(model);if(model.userData.armored)person.body.add(model.userData.armored);person.detailed=true;person.identity=identity;
    const armored=model.userData.armored;if(armored)armored.visible=!!person.armored;if(!person.coach)model.visible=!person.armored;
    model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});
  }
  let refresh=0,time=0;
  return {update(dt){
    time+=dt;refresh+=dt;if(refresh<1/20)return;refresh=0;
    for(const actor of animated){
      const {person,human,armored,weapon,armorWeapon,armorGround,rig,armorRig,cloth,lapel,identity}=actor;
      const white=uniformWhite(person.side);
      if(actor.white!==white){actor.white=white;rig.setUniform(white);const old=rig.mesh.material;rig.mesh.material=identityMaterial(officialSource.material,identity,{uniform:true,white});old.dispose();cloth.material.color.set(white?'#dcdcd3':'#172a43');lapel.material.color.set(white?'#bfc1b8':'#0c1b30');applyUniform(armorRig,white,configureCloth);}
      human.visible=!person.armored;armored.visible=!!person.armored;weapon.visible=false;armorWeapon.visible=!!person.sideWaiting;armorGround.visible=false;
    }
  }};
}
