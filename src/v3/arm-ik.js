import {Quaternion,Vector3} from 'three';

// Analytic two-bone solve in the mesh's bind coordinates. The elbow pole
// preserves the original sleeve's bend plane rather than flipping at extension.
export function solveArm(shoulder,elbow,wrist,target){
  const upper=elbow.clone().sub(shoulder),lower=wrist.clone().sub(elbow);
  const a=upper.length(),b=lower.length(),axis=target.clone().sub(shoulder);
  const distance=Math.max(Math.abs(a-b)+1e-5,Math.min(a+b-1e-5,axis.length()));
  axis.normalize();
  let pole=upper.clone().addScaledVector(axis,-upper.dot(axis));
  if(pole.lengthSq()<1e-8)pole=new Vector3(0,0,1).addScaledVector(axis,-axis.z);
  pole.normalize();
  const along=(a*a-b*b+distance*distance)/(2*distance);
  const joint=shoulder.clone().addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)));
  const reached=shoulder.clone().addScaledVector(axis,distance);
  const upperRotation=new Quaternion().setFromUnitVectors(upper.normalize(),joint.clone().sub(shoulder).normalize());
  const lowerDirection=reached.clone().sub(joint).normalize().applyQuaternion(upperRotation.clone().invert());
  const lowerRotation=new Quaternion().setFromUnitVectors(lower.normalize(),lowerDirection);
  return {upperRotation,lowerRotation,reached,joint};
}
