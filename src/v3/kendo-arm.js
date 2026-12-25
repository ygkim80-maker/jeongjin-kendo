import {Vector3} from 'three';

// A kendoka's elbows fold in front of the body while the two hands stay on
// the handle. An outward side pole makes an overhead lift resemble swimming.
export function solveKendoElbow(shoulder,wrist,lengths){
  const axis=wrist.clone().sub(shoulder),distance=axis.length();
  if(distance<1e-6)return shoulder.clone().add(new Vector3(0,-.16,.12));
  axis.multiplyScalar(1/distance);
  const pole=new Vector3(0,-.55,.85);
  pole.addScaledVector(axis,-pole.dot(axis));
  if(pole.lengthSq()<1e-8)pole.set(0,0,1).addScaledVector(axis,-axis.z);
  pole.normalize();
  if(lengths){
    const [upper,lower]=lengths;
    const along=Math.min(upper,(upper*upper-lower*lower+distance*distance)/(2*distance));
    const bend=Math.sqrt(Math.max(0,upper*upper-along*along));
    return shoulder.clone().addScaledVector(axis,along).addScaledVector(pole,bend);
  }
  const reach=Math.max(.30,distance*.53),height=Math.sqrt(Math.max(.004,reach*reach-distance*distance*.25));
  const elbow=shoulder.clone().lerp(wrist,.5).addScaledVector(pole,height);
  // Remain inside the shoulder-to-grip envelope, including crossed do cuts.
  elbow.x=shoulder.x*.65+wrist.x*.35;
  return elbow;
}
