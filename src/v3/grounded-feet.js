import {Vector3} from 'three';
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};

// Visual feet only: scoring positions and attack timing remain in the engine.
export class GroundedKendoFeet{
  constructor(){this.anchors=null;this.previous=null;this.phase=-1;this.travel=0;this.attackElapsed=-1;}
  update(root,state,wind,dt){
    root.updateWorldMatrix(true,false);
    const position=root.getWorldPosition(new Vector3());
    const moved=this.previous?position.distanceTo(this.previous):0;this.previous=position.clone();
    const attack=state.state==='attack',e=state.elapsed||0;
    const reset=!this.anchors||moved>1.2||(attack&&e<this.attackElapsed);
    const target=[-.13,.13].map((x,i)=>root.localToWorld(new Vector3(x,0,i?.19:-.19)).setY(.06));
    if(reset){this.anchors=target.map(p=>p.clone());this.travel=0;this.phase=-1;}
    this.travel+=Math.min(moved,.10);
    let phase,blend,swing,lift=0;
    if(attack&&e<=wind){
      phase=-1;blend=smooth((e-wind+.14)/.14);swing=state.zone==='hikiDo'||state.zone==='hikiMen'?0:1;
      lift=Math.sin(blend*Math.PI)*.022;
    }else{
      // A deliberate low sliding step, never a global high-frequency walking sine.
      const p=attack?Math.max(0,e-wind)/.34:this.travel/.30;
      phase=Math.floor(p);blend=smooth(p-phase);swing=phase%2;lift=Math.sin(blend*Math.PI)*.012;
      if(moved<.0002&&!attack){blend=1;lift=0;}
    }
    if(phase!==this.phase){if(this.last)this.anchors=this.last.map(p=>p.clone().setY(.06));this.phase=phase;}
    const feet=target.map((goal,i)=>{
      const p=this.anchors[i].clone();if(i===swing)p.lerp(goal,blend);
      const local=root.worldToLocal(p.clone());
      local.x=i?.13:-.13;local.z=Math.max(-.29,Math.min(.29,local.z));
      const grounded=root.localToWorld(local);grounded.y=.06+(i===swing?lift:0);return grounded;
    });
    this.last=feet.map(p=>p.clone());this.attackElapsed=attack?e:-1;return feet;
  }
}
