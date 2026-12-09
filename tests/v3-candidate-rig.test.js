import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BufferGeometry,Float32BufferAttribute,Mesh,Group,MeshStandardMaterial} from 'three';
import {rigCandidateTorso} from '../src/v3/candidate-rig.js';
test('actual candidate rest shape is unchanged and lower-body vertices remain fixed',()=>{
  const b=readFileSync(new URL('../public/models/candidates/mint-kendo-static.glb',import.meta.url));
  const length=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+length)),a=j.accessors[0],v=j.bufferViews[a.bufferView];
  const offset=28+length+(v.byteOffset||0)+(a.byteOffset||0);
  const array=new Float32Array(a.count*3);for(let i=0;i<array.length;i++)array[i]=b.readFloatLE(offset+i*4);
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(array,3));
  const parent=new Group(),source=new Mesh(g,new MeshStandardMaterial());parent.add(source);
  const rig=rigCandidateTorso(source);
  assert.deepEqual(rig.mesh.geometry.getAttribute('position').array,array);
  for(let t=0;t<6;t+=.13){rig.pose(t,true);const d=rig.diagnostics();assert.equal(d.finite,true);assert.ok(d.maxLowerDisplacement<1e-6);}
  rig.pose(0,false);assert.equal(source.visible,false);
});
