import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three';
import {GroundedKendoFeet} from '../src/v3/grounded-feet.js';
test('kendo feet stay low, parallel and within a restrained stance throughout forward and retreating cuts',()=>{
  for(const zone of ['men','kote','do','hikiDo','gyakuDo','tsuki']){
    const root=new Group(),feet=new GroundedKendoFeet();root.rotation.y=Math.PI/2;
    for(let i=0;i<180;i++){
      const t=i/120;root.position.x=t*(zone==='hikiDo'?-.55:.55);root.updateMatrixWorld(true);
      const world=feet.update(root,{state:'attack',zone,elapsed:t},.24,1/120);
      for(let j=0;j<2;j++){assert.ok(world[j].y>=.06-1e-8&&world[j].y<=.082+1e-8);const local=root.worldToLocal(world[j].clone());assert.ok(Math.abs(local.z)<=.290001);assert.ok(Math.abs(local.x-(j?.13:-.13))<1e-6);}
      assert.ok(world.some(p=>Math.abs(p.y-.06)<1e-8),'at least one foot must remain grounded');
    }
  }
});
