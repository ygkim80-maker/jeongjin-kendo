import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BufferGeometry,Float32BufferAttribute,BufferAttribute,Mesh,Group,MeshStandardMaterial} from 'three';
import {rigCandidateTorso} from '../src/v3/candidate-rig.js';
import {planShinaiRepair} from '../src/v3/shinai-repair.js';
test('actual candidate rest shape is unchanged and lower-body vertices remain fixed',()=>{
  const b=readFileSync(new URL('../public/models/candidates/mint-kendo-static.glb',import.meta.url));
  const length=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+length)),a=j.accessors[0],v=j.bufferViews[a.bufferView];
  const offset=28+length+(v.byteOffset||0)+(a.byteOffset||0);
  const array=new Float32Array(a.count*3);for(let i=0;i<array.length;i++)array[i]=b.readFloatLE(offset+i*4);
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(array,3));
  const ia=j.accessors[3],iv=j.bufferViews[ia.bufferView],io=28+length+(iv.byteOffset||0)+(ia.byteOffset||0),indices=new Uint32Array(ia.count);
  for(let i=0;i<indices.length;i++)indices[i]=b.readUInt32LE(io+i*4);
  g.setIndex(new BufferAttribute(indices,1));
  const original=Array.from(indices),plan=planShinaiRepair(g);
  assert.deepEqual(Array.from(g.index.array),original,'planning never edits original geometry');
  assert.equal(plan.kept.length+plan.removed.length,indices.length);
  assert.ok(plan.removed.length/indices.length<.04);
  assert.ok(plan.length>.6&&plan.length<.9);
  for(const i of plan.removed)assert.ok(array[i*3+1]>.24,'never removes hands or lower body');
  const parent=new Group(),source=new Mesh(g,new MeshStandardMaterial());parent.add(source);
  const rig=rigCandidateTorso(source);
  assert.deepEqual(rig.mesh.geometry.getAttribute('position').array,array);
  for(let t=0;t<6;t+=.13){rig.pose(t,true);const d=rig.diagnostics();assert.equal(d.finite,true);assert.ok(d.maxLowerDisplacement<1e-6);}
  for(const t of [0,.9,1.8,2.7,3.6]){
    rig.pose(t,true,true);const d=rig.diagnostics(true);
    assert.ok(d.finite);assert.ok(d.maxLowerDisplacement<1e-6);
    assert.ok(d.maxStretch<1.5,`unsafe edge stretch ${d.maxStretch}`);
  }
  for(let t=0;t<2.6;t+=.13){rig.pose(t,false,false,t);const d=rig.diagnostics(true);assert.ok(d.finite);assert.ok(d.maxStretch<1.5,`sequence ${t}: ${d.maxStretch} ${JSON.stringify(d.worstEdge)}`);}
  rig.pose(0,false);assert.equal(source.visible,false);
});
