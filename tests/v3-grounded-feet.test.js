import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three';
import {GroundedKendoFeet} from '../src/v3/grounded-feet.js';
import {attackTravel} from '../src/footwork.js';
test('kendo feet stay low, parallel and within a restrained stance throughout forward and retreating cuts',()=>{
  for(const zone of ['men','kote','do','hikiDo','gyakuDo','tsuki']){
    const root=new Group(),feet=new GroundedKendoFeet();root.rotation.y=Math.PI/2;
    for(let i=0;i<180;i++){
      const t=i/120;root.position.x=t*(zone==='hikiDo'?-.55:.55);root.updateMatrixWorld(true);
      const world=feet.update(root,{state:'attack',zone,elapsed:t},.24,1/120);
      for(let j=0;j<2;j++){assert.ok(world[j].y>=.06-1e-8&&world[j].y<=.082+1e-8);const local=root.worldToLocal(world[j].clone());assert.ok(Math.hypot(local.x,local.z)<=.480001);}
      assert.ok(world.some(p=>Math.abs(p.y-.06)<1e-8),'at least one foot must remain grounded');
    }
  }
});

test('the driving rear foot gathers under the hakama by contact instead of remaining a detached foot behind the lunge',()=>{
  const root=new Group(),feet=new GroundedKendoFeet();root.rotation.y=Math.PI/2;
  let world;
  for(let i=0;i<=29;i++){
    const elapsed=i/120;root.position.x=attackTravel(elapsed,.24,'men');
    world=feet.update(root,{state:'attack',zone:'men',elapsed},.24,1/120);
  }
  const rear=root.worldToLocal(world[0].clone());
  assert.ok(rear.z>-.30,'rear foot must recover underneath the continuous garment at contact');
});

test('a support foot stays on its floor point through a diagonal instead of sliding sideways with the root',()=>{
  const root=new Group(),feet=new GroundedKendoFeet();root.rotation.y=Math.PI/2;
  feet.update(root,{state:'idle',elapsed:0},.24,1/120);
  let previous=feet.last.map(p=>p.clone());
  for(let i=1;i<45;i++){
    root.position.set(i*.003,0,-i*.0015);
    const world=feet.update(root,{state:'idle',elapsed:i/120},.24,1/120);
    assert.ok(world.some((p,j)=>p.distanceTo(previous[j])<1e-8),'at least one floor contact is stationary in world space');
    previous=world.map(p=>p.clone());
  }
});

test('exchange reset discards old floor contacts instead of dragging feet from the previous opponent position',()=>{
  const root=new Group(),feet=new GroundedKendoFeet();
  feet.update(root,{state:'attack',elapsed:.8,zone:'men'},.24,1/60);
  root.position.set(3,0,2);
  const world=feet.update(root,{state:'attack',elapsed:0,zone:'men'},.24,1/60);
  for(let j=0;j<2;j++)assert.ok(world[j].distanceTo(root.localToWorld(new Vector3(j?.13:-.13,.06,j?.19:-.19)))<1e-6);
});
