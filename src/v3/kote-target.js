import {Vector3,MathUtils} from 'three';

// Project the opponent's forward glove onto the attacker's local cutting plane.
export function aimKote(hand,tip,wrist,blend){
  const direction=tip.clone().sub(hand);
  const length=direction.length();
  if(length<1e-6||wrist.distanceToSquared(hand)<1e-8)return tip.clone();
  direction.normalize();
  const target=wrist.clone().sub(hand).normalize();
  // Keep the cut in front of the fighter when the opponent has already passed.
  if(target.z<=0)return tip.clone();
  const weight=MathUtils.clamp(blend,0,1);
  direction.lerp(target,weight);
  if(direction.lengthSq()<1e-8)return tip.clone();
  return hand.clone().addScaledVector(direction.normalize(),length);
}
