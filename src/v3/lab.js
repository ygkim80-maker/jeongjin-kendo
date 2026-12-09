import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {rigCandidateTorso} from './candidate-rig.js';
import {planShinaiRepair,buildShinaiShaft} from './shinai-repair.js';
const canvas=document.getElementById('scene'),renderer=new T.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;
const scene=new T.Scene();scene.background=new T.Color('#28343c');
scene.add(new T.HemisphereLight('#e7efff','#3b3026',2));
const sun=new T.DirectionalLight('#ffe4c1',3);sun.position.set(-3,5,4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);scene.add(sun);
const rim=new T.DirectionalLight('#9dc9df',2);rim.position.set(3,3,-3);scene.add(rim);
const floor=new T.Mesh(new T.PlaneGeometry(12,12),new T.MeshStandardMaterial({color:'#605747',roughness:.8}));floor.rotation.x=-Math.PI/2;floor.position.y=-.045;floor.receiveShadow=true;scene.add(floor);
const camera=new T.PerspectiveCamera(35,1,.05,30);let side=false,playing=false,last=0,character=null,rig=null,rigging=false,clock=0;
let repaired=false,repair=null;
let armTrial=false;
const armButton=document.createElement('button');armButton.textContent='팔 연결 소범위 시험';document.querySelector('header').append(armButton);
armButton.onclick=()=>{armTrial=!armTrial;armButton.textContent=armTrial?'팔 시험 정지':'팔 연결 소범위 시험';};
const repairButton=document.createElement('button');repairButton.textContent='죽도 몸통 교체 비교';repairButton.disabled=true;document.querySelector('header').append(repairButton);
repairButton.onclick=()=>{if(!repair)return;repaired=!repaired;rig.mesh.geometry.setIndex(repaired?repair.plan.kept:repair.original);repair.shaft.visible=repaired;repairButton.textContent=repaired?'원본 죽도로':'죽도 몸통 교체 비교';};
new GLTFLoader().load('/models/candidates/mint-kendo-static.glb',gltf=>{
  const model=gltf.scene,bounds=new T.Box3().setFromObject(model);
  model.scale.setScalar(1.8/bounds.getSize(new T.Vector3()).y);
  const scaled=new T.Box3().setFromObject(model),center=scaled.getCenter(new T.Vector3());
  model.position.set(-center.x,-scaled.min.y,-center.z);
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  character=new T.Group();character.add(model);scene.add(character);
  const meshes=[];model.traverse(o=>{if(o.isMesh)meshes.push(o);});
  if(meshes.length===1)rig=rigCandidateTorso(meshes[0]);
  if(rig){try{
    const plan=planShinaiRepair(rig.mesh.geometry),shaft=buildShinaiShaft(plan.start,plan.end);
    const chest=rig.mesh.skeleton.bones.find(b=>b.name==='rightHand');
    // Shaft vertices are authored in original mesh coordinates. Convert its
    // start through the mesh and then into the chest socket's local space.
    shaft.position.copy(chest.worldToLocal(rig.mesh.localToWorld(plan.start.clone())));
    chest.add(shaft);shaft.visible=false;
    repair={plan,shaft,original:Array.from(rig.mesh.geometry.index.array)};repairButton.disabled=false;
  }catch(error){document.getElementById('check').textContent=`죽도 교체 보류: ${error.message}`;}}
  document.getElementById('status').textContent='9관절 연결 · 팔 소범위 시험 가능 / 전체 공격 모션 미완성';
},undefined,()=>{document.getElementById('status').textContent='모델 로드 실패';});
document.getElementById('side').onclick=()=>{side=!side;};
document.getElementById('rig').onclick=()=>{rigging=!rigging;document.getElementById('rig').textContent=rigging?'원본 자세로':'상체 변형 시험';};
document.getElementById('play').onclick=()=>{playing=!playing;document.getElementById('play').textContent=playing?'회전 정지':'외형 회전 보기';};
new ResizeObserver(()=>{const r=canvas.getBoundingClientRect();renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();}).observe(canvas.parentElement);
let checkTime=0;
function frame(now){const dt=Math.min(.04,(now-last)/1000||0);last=now;clock+=dt;if(playing&&character)character.rotation.y+=dt*.4;if(rig){rig.pose(clock,rigging,armTrial);checkTime+=dt;if(checkTime>.5){checkTime=0;const d=rig.diagnostics();document.getElementById('check').textContent=`하체 위치 오차 ${d.maxLowerDisplacement.toFixed(6)} · 좌표 정상 ${d.finite?'예':'아니오'} · ${d.bones}관절 연결 시험`;}}camera.position.set(side?3.5:1.3,1.65,side?.5:3.8);camera.lookAt(0,.95,0);renderer.render(scene,camera);requestAnimationFrame(frame);}requestAnimationFrame(frame);
