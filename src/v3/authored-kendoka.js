import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Authored, zero-cost skinned prototype. No external model or generated media.
export function createAuthoredKendoka(){
  const root=new T.Group(),bones=[],ids={};
  function bone(name,parent,x,y,z){const b=new T.Bone();b.name=name;b.position.set(x,y,z);ids[name]=bones.length;bones.push(b);(parent||root).add(b);return b;}
  const hips=bone('hips',null,0,.94,0),spine=bone('spine',hips,0,.20,0),chest=bone('chest',spine,0,.23,0);
  const neck=bone('neck',chest,0,.17,0),head=bone('head',neck,0,.12,0);
  for(const [side,s] of [['left',-1],['right',1]]){
    const thigh=bone(`${side}Thigh`,hips,s*.105,0,0),shin=bone(`${side}Shin`,thigh,0,-.44,0);
    bone(`${side}Foot`,shin,0,-.43,.04);
    const shoulder=bone(`${side}Shoulder`,chest,s*.20,.075,0);
    const arm=bone(`${side}Arm`,shoulder,0,0,0),forearm=bone(`${side}Forearm`,arm,0,-.27,0);
    bone(`${side}Hand`,forearm,0,-.25,0);
  }
  root.updateMatrixWorld(true);
  const skeleton=new T.Skeleton(bones),parts=[];
  function loft(rings,names,pleats=0){
    const positions=[],indices=[],skinIndices=[],skinWeights=[],segments=40;
    for(let r=0;r<rings.length;r++){
      const [cx,y,cz,rx,rz]=rings[r];
      for(let i=0;i<=segments;i++){
        const a=i/segments*Math.PI*2,p=1+pleats*Math.cos(a*10);
        const point=new T.Vector3(cx+Math.sin(a)*rx*p,y,cz+Math.cos(a)*rz*p);
        positions.push(...point.toArray());
        const candidates=names.map(name=>({id:ids[name],distance:point.distanceTo(bones[ids[name]].getWorldPosition(new T.Vector3()))})).sort((a,b)=>a.distance-b.distance);
        const [a0,a1=a0]=candidates,wa=1/Math.max(.04,a0.distance)**3,wb=1/Math.max(.04,a1.distance)**3;
        skinIndices.push(a0.id,a1.id,0,0);skinWeights.push(wa/(wa+wb),wb/(wa+wb),0,0);
      }
    }
    for(let r=0;r<rings.length-1;r++)for(let i=0;i<segments;i++){const a=r*(segments+1)+i,b=a+segments+1;indices.push(a,a+1,b,a+1,b+1,b);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(skinIndices,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(skinWeights,4));g.setIndex(indices);g.computeVertexNormals();parts.push(g);
  }
  // Continuous tailored torso, rather than an open cylinder with pad shoulders.
  loft([[0,.89,0,.17,.12],[0,1.02,0,.18,.13],[0,1.20,0,.21,.14],[0,1.40,0,.23,.13],[0,1.48,0,.18,.11],[0,1.54,0,.065,.065]],['hips','spine','chest','neck']);
  for(const [side,s] of [['left',-1],['right',1]]){
    loft([[s*.20,1.46,0,.10,.10],[s*.22,1.32,0,.085,.085],[s*.22,1.15,0,.069,.072],[s*.22,.98,0,.06,.06],[s*.22,.87,0,.052,.055]],[`${side}Shoulder`,`${side}Arm`,`${side}Forearm`,`${side}Hand`]);
    loft([[s*.105,.97,0,.11,.125],[s*.105,.82,0,.13,.15],[s*.105,.55,0,.16,.18],[s*.105,.25,0,.18,.20],[s*.105,.10,0,.18,.20]],[`hips`,`${side}Thigh`,`${side}Shin`],.055);
  }
  const material=new T.MeshStandardMaterial({color:'#1b2e48',roughness:.91,side:T.DoubleSide});
  const body=new T.SkinnedMesh(mergeGeometries(parts),material);body.name='authored-skinned-clothing';body.add(hips);root.add(body);body.bind(skeleton);body.castShadow=true;body.receiveShadow=true;
  const armor=new T.MeshPhysicalMaterial({color:'#111a22',roughness:.30,metalness:.16,clearcoat:.5});
  const skin=new T.MeshStandardMaterial({color:'#bf9979',roughness:.85});
  function mesh(parent,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;parent.add(o);return o;}
  const helmet=mesh(head,new T.SphereGeometry(.15,32,24),armor,0,.03,0);helmet.scale.set(.87,1.08,1);
  const metal=new T.MeshStandardMaterial({color:'#a9b4b7',metalness:.85,roughness:.30});
  for(let i=0;i<9;i++)mesh(head,new T.BoxGeometry(.20,.008,.012),metal,0,-.065+i*.023,.144);
  for(const s of [-1,1])mesh(head,new T.BoxGeometry(.055,.20,.16),material,s*.13,-.075,-.005);
  const doMesh=mesh(chest,new T.SphereGeometry(.23,32,20),armor,0,-.12,.015);doMesh.scale.set(1,.77,.66);
  for(let i=-2;i<=2;i++)mesh(hips,new T.BoxGeometry(.075,.24,.027),armor,i*.073,-.06,.14+(.02-Math.abs(i)*.01));
  for(const side of ['left','right']){
    const foot=mesh(bones[ids[`${side}Foot`]],new T.SphereGeometry(.075,20,12),skin,0,-.035,.075);foot.scale.set(.72,.42,1.65);
    const glove=mesh(bones[ids[`${side}Hand`]],new T.SphereGeometry(.065,20,14),armor,0,-.02,0);glove.scale.set(.8,1.1,.85);
  }
  // Separate weapon, attached to a true hand socket instead of a billboard.
  const shinai=mesh(bones[ids.rightHand],new T.CylinderGeometry(.012,.019,1.12,12),new T.MeshStandardMaterial({color:'#c6aa77',roughness:.68}),0,-.06,.48);
  shinai.rotation.x=Math.PI/2;
  const get=name=>bones[ids[name]];
  const down=new T.Vector3(0,-1,0),up=new T.Vector3(0,1,0);
  function aimBone(b,target){
    root.updateMatrixWorld(true);
    const direction=target.clone().sub(b.getWorldPosition(new T.Vector3())).normalize();
    const parentRotation=b.parent.getWorldQuaternion(new T.Quaternion());
    b.quaternion.copy(new T.Quaternion().setFromUnitVectors(down,direction).premultiply(parentRotation.invert()));
    root.updateMatrixWorld(true);
  }
  function reach(side,target){
    const arm=get(`${side}Arm`),forearm=get(`${side}Forearm`),shoulder=arm.getWorldPosition(new T.Vector3());
    const axis=target.clone().sub(shoulder),d=Math.min(.519,axis.length());axis.normalize();
    const along=(.27**2-.25**2+d*d)/(2*d),height=Math.sqrt(Math.max(0,.27**2-along**2));
    const bend=new T.Vector3(side==='left'?-1:1,-.3,-.1);bend.addScaledVector(axis,-bend.dot(axis)).normalize();
    const elbow=shoulder.clone().addScaledVector(axis,along).addScaledVector(bend,height);
    aimBone(arm,elbow);aimBone(forearm,target);
  }
  function pose(t=0,action='idle'){
    const cut=action==='men'?Math.max(0,Math.sin(Math.min(1,t)*Math.PI)):0;
    get('spine').rotation.x=.015+cut*.045;
    root.updateMatrixWorld(true);
    const grip=new T.Vector3(0,1.20+cut*.52,.38-cut*.22);
    const direction=new T.Vector3(0,.30+cut*.65,1-cut*1.2).normalize();
    reach('right',grip);reach('left',grip.clone().addScaledVector(direction,-.17));
    // Hand-constrained shinai: local placement compensates the hand's pose.
    const hand=get('rightHand'),inverse=hand.getWorldQuaternion(new T.Quaternion()).invert();
    shinai.quaternion.copy(new T.Quaternion().setFromUnitVectors(up,direction).premultiply(inverse));
    shinai.position.copy(direction.clone().multiplyScalar(.44).applyQuaternion(inverse));
    root.updateMatrixWorld(true);skeleton.update();
  }
  pose();return {root,body,skeleton,bones,pose};
}
