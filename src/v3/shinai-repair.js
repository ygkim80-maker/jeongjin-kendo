import * as T from 'three';

// Specific to the inspected Mint asset: fit the exposed upper shaft, never
// infer limbs or silently cut arbitrary geometry in a different model.
export function planShinaiRepair(geometry){
  const p=geometry.getAttribute('position'),idx=geometry.index;
  const samples=[];
  for(let i=0;i<p.count;i++)if(p.getX(i)>.32&&p.getY(i)>.72)samples.push(new T.Vector3().fromBufferAttribute(p,i));
  if(samples.length<12||!idx)throw new Error('Candidate shaft landmarks do not match');
  const mean=samples.reduce((a,v)=>a.add(v),new T.Vector3()).multiplyScalar(1/samples.length);
  let yy=0,xy=0,zy=0;for(const v of samples){const dy=v.y-mean.y;yy+=dy*dy;xy+=(v.x-mean.x)*dy;zy+=(v.z-mean.z)*dy;}
  if(yy<1e-5)throw new Error('Insufficient shaft sample spread');
  const at=y=>new T.Vector3(mean.x+xy/yy*(y-mean.y),y,mean.z+zy/yy*(y-mean.y));
  const start=at(.28),end=at(.945),axis=end.clone().sub(start),length=axis.length();axis.normalize();
  const isShaft=i=>{
    const v=new T.Vector3().fromBufferAttribute(p,i),relative=v.sub(start),t=relative.dot(axis);
    return t>=-.015&&t<=length+.035&&relative.addScaledVector(axis,-t).length()<.085;
  };
  const kept=[],removed=[];
  for(let i=0;i<idx.count;i+=3){const triangle=[idx.getX(i),idx.getX(i+1),idx.getX(i+2)];(triangle.every(isShaft)?removed:kept).push(...triangle);}
  if(removed.length<60||removed.length>idx.count*.12)throw new Error('Unsafe shaft removal size');
  return {start,end,kept,removed,length};
}

export function buildShinaiShaft(start,end){
  const root=new T.Group(),length=start.distanceTo(end);
  root.position.copy(start);root.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.clone().sub(start).normalize());
  const bamboo=new T.MeshStandardMaterial({color:'#c9aa73',roughness:.72});
  const joint=new T.MeshStandardMaterial({color:'#9b7d4e',roughness:.8});
  const leather=new T.MeshStandardMaterial({color:'#dfd8bc',roughness:.9});
  function cylinder(radius,height,y,material){const o=new T.Mesh(new T.CylinderGeometry(radius*.88,radius,height,20),material);o.position.y=y;o.castShadow=true;root.add(o);return o;}
  cylinder(.022,length,length/2,bamboo);
  for(const ratio of [.22,.48,.72])cylinder(.023,.012,length*ratio,joint);
  cylinder(.023,.055,length-.024,leather);
  const dark=new T.MeshStandardMaterial({color:'#8b714a',roughness:.85});
  for(let i=0;i<4;i++){const a=i*Math.PI/2;const seam=new T.Mesh(new T.CylinderGeometry(.001,.001,length-.055,6),dark);seam.position.set(Math.cos(a)*.020,(length-.055)/2,Math.sin(a)*.020);root.add(seam);}
  return root;
}
