import * as T from 'three';
// Identity stays independent of uniform selection: left white, right red.
export const competitorFlag=side=>side==='player'||side==='blue'||side===0?'white':'red';
export const competitorFlagSign=side=>competitorFlag(side)==='red'?1:-1;
export function applyUniform(rig,white,configureCloth){
 configureCloth(rig.mesh.material,white);rig.mesh.material.needsUpdate=true;
 rig.hakama.material.color.set(white?'#dfded3':'#172a45');
}
export function attachCompetitorRibbon(rig,side){
 const flag=competitorFlag(side),root=new T.Group();root.name='competitor-ribbon-'+flag;root.userData.competitorFlag=flag;
 const dark=new T.MeshStandardMaterial({color:'#101820',roughness:.85});
 const color=new T.MeshStandardMaterial({color:flag==='red'?'#ed3042':'#fffbe9',roughness:.8,emissive:flag==='red'?'#ed3042':'#fffbe9',emissiveIntensity:.12});
 const border=new T.Mesh(new T.BoxGeometry(.085,.48,.014),dark);border.position.y=-.22;root.add(border);
 const tail=new T.Mesh(new T.BoxGeometry(.065,.46,.027),color);tail.position.y=-.22;root.add(tail);
 const knot=new T.Mesh(new T.BoxGeometry(.10,.045,.045),color);root.add(knot);
 root.position.set(-.04,.10,-.41);rig.head.b.add(root);return root;
}
