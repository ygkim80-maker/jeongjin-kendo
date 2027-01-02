import {waitingArmPose} from '../src/v3/waiting-arm-pose.js';
import {identityGeometry,characterIdentity} from '../src/v3/character-identities.js';
import {createGameRig} from '../src/v3/game-rig.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {Match} from '../src/engine.js';
import {scoreboardState} from '../src/v3/arena-scoreboards.js';
import {installBenchAthletes} from '../src/v3/bench-athletes.js';

function source(name){
  const b=readFileSync(new URL(`../public/models/candidates/${name}.glb`,import.meta.url));
  const length=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+length)),primitive=j.meshes[0].primitives[0];
  const read=id=>{const a=j.accessors[id],view=j.bufferViews[a.bufferView],offset=28+length+(view.byteOffset??0)+(a.byteOffset??0),count=a.count*(a.type==='VEC3'?3:1),bytes=a.componentType===5123?2:4;
    return Array.from({length:count},(_,i)=>a.componentType===5126?b.readFloatLE(offset+i*bytes):bytes===2?b.readUInt16LE(offset+i*bytes):b.readUInt32LE(offset+i*bytes));};
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(read(primitive.attributes.POSITION),3));g.setIndex(read(primitive.indices));return new T.Mesh(g,new T.MeshStandardMaterial());
}
test('arena displays actual scores, team order, clock and scoring side',()=>{
  const m=new Match();m.reset({team:true,teamSize:5});m.bout=3;m.time=231.1;m.player.score=1;m.teamScore.player=2;
  let s=scoreboardState(m,['KOR','JPN']);assert.equal(s.clock,'03:52');assert.equal(s.round,'단체전 · 중견');assert.deepEqual(s.scores,[2,0]);assert.equal(s.scoreText[0],'2 (1)');assert.deepEqual(s.current,[1,0]);assert.deepEqual(s.names,['KOR','JPN']);
  m.pointWait=2;m.player.state='hit';s=scoreboardState(m);assert.equal(s.point,1);assert.equal(s.status,'한 판');
  m.pointWait=0;assert.equal(scoreboardState(m).point,-1);
});
test('waiting athletes and coach use distinct standing and kneeling geometry with grounded feet',()=>{
  const people=[{body:new T.Group(),arms:[],side:-1,index:0},{body:new T.Group(),arms:[],side:1,index:1},{body:new T.Group(),arms:[],side:1,index:0,coach:true}];
  installBenchAthletes(people,source('mint-kendo-static'),source('mint-official-static'),()=>{});
  for(const person of people){
    assert.equal(person.detailed,true);person.body.updateMatrixWorld(true);
    if(!person.coach){const upper=person.body.getObjectByName('standing-waiting-kendoka').children.find(o=>o.isSkinnedMesh),p=upper.geometry.getAttribute('position');for(let i=0;i<p.count;i++)assert.ok(p.getY(i)>.0199||Math.abs(p.getX(i))>.2299,'no source trouser strips below the waist');}
    const bounds=new T.Box3().setFromObject(person.body);
    assert.ok(bounds.min.y>-.025&&bounds.min.y<.08,`feet ${bounds.min.y}`);
    assert.ok(bounds.max.y>(person.coach?1:1.8)&&bounds.max.y<3.2,`height ${bounds.max.y}`);
    person.body.traverse(o=>{if(o.isMesh){assert.ok(o.geometry.getAttribute('position').count>0);}});
  }
});

test('single-hand waiting frees the right glove and restores common grip for combat',()=>{
 const rig=createGameRig(source('mint-kendo-static')),hand=new T.Vector3(-.20,-.04,.12),tip=hand.clone().add(new T.Vector3(0,-.7,.714)),feet=rig.legs.map(l=>l.a.clone());
 const common=rig.mesh.geometry.getAttribute('skinIndex');
 const right=new T.Vector3(.23,.25,.30);rig.update({hand,tip,feet,wrists:[hand,right]});
 assert.notEqual(rig.mesh.geometry.getAttribute('skinIndex'),common);assert.ok(rig.diagnostics().finite);
 assert.ok(rig.arms[1].hand.b.getWorldPosition(new T.Vector3()).distanceTo(right)<1e-6);
 rig.update({hand:rig.rear.clone(),tip:rig.rear.clone().add(new T.Vector3(0,.4,1)),feet});assert.equal(rig.mesh.geometry.getAttribute('skinIndex'),common);assert.ok(rig.diagnostics().finite);
});

test('waiting elbows stay beside the torso and coach palms turn toward the thighs',()=>{
 const a=waitingArmPose(false),c=waitingArmPose(true);for(const e of [...a.elbows,...c.elbows])assert.ok(Math.abs(e.x)<=.26);
 assert.ok(a.targets.every(w=>w.y<-.07&&Math.abs(w.z)<.10));assert.ok(c.targets.every(w=>w.y<-.10&&w.z>.10));
 assert.ok(c.handTurns.every(q=>q.angleTo(new T.Quaternion())<.2));
});
test('cast head sculpt changes facial geometry while keeping the body and source intact',()=>{
 const g=source('mint-official-static').geometry,p=g.getAttribute('position'),before=p.array.slice(),a=identityGeometry(g,characterIdentity(-1,0)),b=identityGeometry(g,characterIdentity(1,1));let headChanges=0;
 for(let i=0;i<p.count;i++){if(p.getY(i)<.63)assert.equal(a.getAttribute('position').getY(i),p.getY(i));else if(a.getAttribute('position').getZ(i)!==p.getZ(i))headChanges++;}
 assert.ok(headChanges>20);assert.deepEqual(p.array,before);assert.notDeepEqual(a.getAttribute('position').array,b.getAttribute('position').array);
});

test('separated teammate bodies can still meet their right gloves at the shared outside target',()=>{
 const locations=[new T.Vector3(-6.6,0,0),new T.Vector3(-7.6,0,-.35)],target=new T.Vector3(-7.1,1.25,-.175),hands=[];
 for(let i=0;i<2;i++){
 const rig=createGameRig(source('mint-kendo-static')),root=new T.Group();root.position.copy(locations[i]);const other=locations[1-i];root.rotation.y=Math.atan2(other.x-locations[i].x,other.z-locations[i].z);rig.mesh.position.y=-rig.sole;root.add(rig.mesh);root.updateMatrixWorld(true);
 const right=rig.mesh.worldToLocal(target.clone()),arm=rig.arms[0],delta=right.clone().sub(arm.s),reach=arm.lengths[0]+arm.lengths[1];if(delta.length()>reach)right.copy(arm.s).addScaledVector(delta.normalize(),reach);
 const hand=new T.Vector3(.22,-.04,-.015),tip=hand.clone().add(new T.Vector3(0,-.035,-.9994));rig.update({hand,tip,wrists:[right,hand],feet:rig.legs.map(l=>l.a.clone())});root.updateMatrixWorld(true);hands.push(rig.arms[0].hand.b.getWorldPosition(new T.Vector3()));
 }
 assert.ok(locations[0].distanceTo(locations[1])>1.0);assert.ok(hands[0].distanceTo(hands[1])<.12,'glove gap '+hands[0].distanceTo(hands[1]));
});

test('uniform selector recolors human and equipped waiting athletes, including their hakama',()=>{
 let white=true;
 const people=Array.from({length:3},(_,index)=>({body:new T.Group(),arms:[],side:1,index,armored:index===0}));
 const waiting=installBenchAthletes(people,source('mint-kendo-static'),source('mint-official-static'),()=>{},()=>white);
 const colors=()=>people.map(p=>{const result=[];p.body.traverse(o=>{if(o.isMesh&&o.material.color)result.push(o.material.color.getHexString());});return result;});
 assert.ok(colors().every(c=>c.includes('dcdcd3')&&c.includes('dfded3')));
 white=false;waiting.update(.1);assert.ok(colors().every(c=>c.includes('172a43')&&c.includes('172a45')&&!c.includes('dfded3')));
 white=true;waiting.update(.1);assert.ok(colors().every(c=>c.includes('dcdcd3')&&c.includes('dfded3')));
});
