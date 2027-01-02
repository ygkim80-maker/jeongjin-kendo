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
test('wide contrasting ribbon follows helmet bone rotation instead of floating behind torso',()=>{
 const head=new T.Bone(),rig={head:{b:head}},r=attachCompetitorRibbon(rig,'blue');assert.equal(r.parent,head);assert.equal(r.children[1].geometry.parameters.width,.065);
 head.updateMatrixWorld(true);const start=r.getWorldPosition(new T.Vector3());head.rotation.y=Math.PI/2;head.updateMatrixWorld(true);assert.ok(start.distanceTo(r.getWorldPosition(new T.Vector3()))>.3);
});
