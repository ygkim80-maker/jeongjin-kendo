import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BufferGeometry,Float32BufferAttribute,BufferAttribute,Mesh,MeshStandardMaterial,Vector3} from 'three';
import {createGameRig} from '../src/v3/game-rig.js';
import {attackMotion} from '../src/motion.js';
import {strikeWind,TIMING} from '../src/engine.js';

function candidate(){
  const b=readFileSync(new URL('../public/models/candidates/mint-kendo-static.glb',import.meta.url));
  const length=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+length));
  const read=id=>{const a=j.accessors[id],v=j.bufferViews[a.bufferView],o=28+length+(v.byteOffset||0)+(a.byteOffset||0),n=a.count*(a.type==='VEC3'?3:1),array=a.componentType===5126?new Float32Array(n):new Uint32Array(n);for(let i=0;i<n;i++)array[i]=a.componentType===5126?b.readFloatLE(o+i*4):b.readUInt32LE(o+i*4);return array;};
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(read(0),3));g.setIndex(new BufferAttribute(read(3),1));return new Mesh(g,new MeshStandardMaterial());
}
test('complete game cage keeps the candidate connected and finite through every attack and counter',()=>{
  const source=candidate(),rig=createGameRig(source),p=rig.mesh.geometry.getAttribute('position'),v=new Vector3();
  assert.equal(rig.mesh.skeleton.bones.length,19);
  assert.ok(rig.diagnostics().removedHandleTriangles>0,'remove the source skinned handle instead of drawing it over the rigid shinai');
  const gloveVertices=[];
  for(let i=0;i<p.count;i++)if(p.getZ(i)>.205&&Math.abs(p.getX(i)+.02)<.13&&p.getY(i)>-.01&&p.getY(i)<.27)gloveVertices.push(i);
  assert.ok(gloveVertices.length>20,'actual glove geometry must be included');
  for(let i=0;i<p.count;i+=7){v.fromBufferAttribute(p,i);const rest=v.clone();rig.mesh.applyBoneTransform(i,v);assert.ok(v.distanceTo(rest)<1e-6,'bind shape must survive');}
  const restHand=new Vector3(0,1.19,.38),restTip=new Vector3(0,1.64,1.42);
  for(const zone of ['men','smallMen','kote','do','gyakuDo','hikiDo','hikiMen','tsuki'])for(const counter of [false,true]){
    if(counter&&zone!=='do')continue;
    const wind=strikeWind(zone,true,3);
    for(let t=0;t<=wind+TIMING.recovery;t+=.035){
      const m=attackMotion(zone,t,wind,restHand,restTip,counter);
      const hand=m.hand.add(new Vector3(0,rig.sole,0)),tip=m.tip.add(new Vector3(0,rig.sole,0));
      const blade=tip.clone().sub(hand),direction=blade.clone().normalize();
      rig.constrainGrip(hand,direction);
      tip.copy(hand).add(blade);
      for(const [i,arm] of rig.arms.entries()){
        const wrist=hand.clone().addScaledVector(direction,i*.19);
        assert.ok(wrist.distanceTo(arm.s)<=arm.s.distanceTo(arm.e)+arm.e.distanceTo(arm.w)+.001,`${zone}: grip exceeds arm reach`);
      }
      rig.update({hand,tip,feet:[new Vector3(-.14,rig.sole+.045,-.2),new Vector3(.14,rig.sole+.045,.23)]});
      const d=rig.diagnostics();assert.ok(d.finite,`${zone}/${t}`);assert.ok(d.maxDisplacement<3,`${zone} unbounded deformation`);
      const a=gloveVertices[0],b=gloveVertices[Math.floor(gloveVertices.length/2)];
      const bindA=new Vector3().fromBufferAttribute(p,a),bindB=new Vector3().fromBufferAttribute(p,b),posedA=bindA.clone(),posedB=bindB.clone();
      rig.mesh.applyBoneTransform(a,posedA);rig.mesh.applyBoneTransform(b,posedB);
      assert.ok(Math.abs(posedA.distanceTo(posedB)-bindA.distanceTo(bindB))<1e-5,'padded grip must keep its shape as the blade rotates');
      for(const l of rig.legs){const actual=l.foot.b.getWorldPosition(new Vector3());assert.ok(actual.distanceTo(new Vector3(l===rig.legs[0]?-.14:.14,rig.sole+.045,l===rig.legs[0]?-.2:.23))<1e-5,'ankle must equal solved target after parent scaling');}
    }
  }
  for(const zone of ['do','gyakuDo']){
    const wind=strikeWind(zone,true,3),prep=attackMotion(zone,.1,wind,restHand,restTip),hit=attackMotion(zone,wind,wind,restHand,restTip);
    assert.equal(Math.sign(prep.hand.x-hit.hand.x),zone==='do'?1:-1,'waist directions stay mirrored');
  }
});
