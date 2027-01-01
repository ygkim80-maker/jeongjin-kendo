import * as T from 'three';
export function waitingArmPose(coach=false){
 const sides=[-1,1];
 return {targets:sides.map(sign=>new T.Vector3(sign*(coach?.17:.25),coach?-.12:-.085,coach?.13:-.085)),
 elbows:sides.map(sign=>new T.Vector3(sign*.25,coach?.20:.225,coach?.015:-.10)),
 handTurns:sides.map(()=>new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),coach?-1.35:0))};
}
