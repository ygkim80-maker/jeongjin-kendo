import {AnimationMixer,LoopOnce,LoopRepeat} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

export const REQUIRED_CLIPS=['idle','men','smallMen','kote','do','gyakuDo','hikiDo','hikiMen','tsuki','menGuard','guard','seme','clinch','bow'];

export function inspectCharacter(gltf){
  const bones=new Set();let skinnedMeshes=0;
  gltf.scene.traverse(object=>{
    if(object.isSkinnedMesh){skinnedMeshes++;for(const bone of object.skeleton.bones)bones.add(bone.name);}
  });
  const clips=new Set(gltf.animations.map(clip=>clip.name));
  return {skinnedMeshes,bones:[...bones],missingClips:REQUIRED_CLIPS.filter(name=>!clips.has(name))};
}

// Isolated asset pipeline: never imported by the production V2 entry point.
// No hidden fallback to the old primitive model when a new asset is invalid.
export async function loadRiggedCharacter(url){
  const gltf=await new GLTFLoader().loadAsync(url);
  const report=inspectCharacter(gltf);
  if(!report.skinnedMeshes||report.bones.length<12)throw new Error('V3 requires a genuinely skinned humanoid skeleton');
  if(report.missingClips.length)throw new Error(`Missing V3 animations: ${report.missingClips.join(', ')}`);
  const mixer=new AnimationMixer(gltf.scene);
  const actions=new Map(gltf.animations.map(clip=>[clip.name,mixer.clipAction(clip)]));
  let current=null;
  return {
    root:gltf.scene,report,
    play(name,{loop=false,fade=.10}={}){
      const next=actions.get(name);
      if(!next)throw new Error(`Unknown V3 animation: ${name}`);
      if(next===current)return;
      next.reset().setLoop(loop?LoopRepeat:LoopOnce,loop?Infinity:1);
      next.clampWhenFinished=!loop;next.play();
      if(current)next.crossFadeFrom(current,fade,false);
      current=next;
    },
    update(dt){mixer.update(Math.max(0,Math.min(dt,.05)));},
    dispose(){mixer.stopAllAction();mixer.uncacheRoot(gltf.scene);gltf.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});},
  };
}
