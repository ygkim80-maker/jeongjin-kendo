import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {competitorFlag,competitorFlagSign,applyUniform,attachCompetitorRibbon} from '../src/v3/competitor-identity.js';
import {buildHumanReferees} from '../src/v3/referees.js';
test('preserve chief right-hand and opposite-facing assistants left-hand red flags',()=>{
 const refs=buildHumanReferees(new T.Scene());
 for(const [i,r] of refs.entries()){assert.equal(Math.sign(r.red.position.x),i===2?-1:1);assert.equal(Math.sign(r.white.position.x),i===2?1:-1);}
});
test('uniform changes never change identity and recolor the separate hakama',()=>{
 const rig={mesh:{material:new T.MeshStandardMaterial()},hakama:{material:new T.MeshStandardMaterial()},head:{b:new T.Bone()}};
 const marker=attachCompetitorRibbon(rig,'white');assert.equal(marker.userData.competitorFlag,'red');
 for(const white of [true,false,true]){applyUniform(rig,white,()=>{});assert.equal(rig.hakama.material.color.getHexString(),white?'dfded3':'172a45');assert.equal(marker.userData.competitorFlag,'red');}
 assert.equal(competitorFlag('blue'),'white');assert.equal(competitorFlagSign('ai'),1);assert.equal(competitorFlagSign('player'),-1);
});
test('thin fitted cloth ribbon follows the helmet without a glowing floating box',()=>{
 const head=new T.Bone(),rig={head:{b:head}},r=attachCompetitorRibbon(rig,'blue');assert.equal(r.parent,head);assert.equal(r.children.length,1);const cloth=r.children[0],p=cloth.geometry.getAttribute('position');assert.ok(Math.abs(p.getX(1)-p.getX(0)-.042)<1e-6);assert.equal(cloth.material.emissiveIntensity,1);assert.equal(cloth.material.emissive.getHex(),0);
 head.updateMatrixWorld(true);const point=new T.Vector3().fromBufferAttribute(p,0),start=cloth.localToWorld(point.clone());head.rotation.y=Math.PI/2;head.updateMatrixWorld(true);assert.ok(start.distanceTo(cloth.localToWorld(point.clone()))>.3);
});
