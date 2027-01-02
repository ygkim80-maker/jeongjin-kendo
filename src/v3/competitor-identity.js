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
 // Thin cloth follows the helmet/neck silhouette instead of a floating box.
 const material=new T.MeshStandardMaterial({color:flag==='red'?'#b82535':'#e8e5da',roughness:.98,side:T.DoubleSide});
 const profile=[[.79,-.301],[.74,-.301],[.69,-.303],[.65,-.332],[.61,-.422],[.57,-.438],[.53,-.407]];
 const vertices=[],uv=[],indices=[],width=.042;
 for(const [i,[y,z]] of profile.entries()){vertices.push(-width/2,y-.65,z,width/2,y-.65,z);uv.push(0,i/(profile.length-1),1,i/(profile.length-1));if(i){const a=(i-1)*2;indices.push(a,a+2,a+1,a+1,a+2,a+3);}}
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
 const cloth=new T.Mesh(geometry,material);cloth.name='fitted-identity-ribbon';root.add(cloth);root.position.x=-.04;rig.head.b.add(root);return root;
}
