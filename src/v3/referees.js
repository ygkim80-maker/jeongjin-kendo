import * as T from 'three';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1,0);
const mat=(color,r=.82)=>new T.MeshStandardMaterial({color,roughness:r});
function add(parent,geometry,material,position=V()){const m=new T.Mesh(geometry,material);m.position.copy(position);m.castShadow=m.receiveShadow=true;parent.add(m);return m;}
function oval(parent,r,scale,material,p){const m=add(parent,new T.SphereGeometry(r,24,16),material,p);m.scale.set(...scale);return m;}
function loft(parent,profile,material,zScale=.74){const m=add(parent,new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),32),material);m.scale.z=zScale;return m;}
function link(parent,a,b,r1,r2,material){const d=b.clone().sub(a);const m=add(parent,new T.CylinderGeometry(r1,r2,d.length(),20,3),material,a.clone().lerp(b,.5));m.quaternion.setFromUnitVectors(Y,d.normalize());return m;}
function patch(parent,points,material){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();return add(parent,g,material);}

export function buildHumanReferees(scene){
  const shirt=mat('#eeeee7'),seam=mat('#c4cbc8'),pants=mat('#63656a'),black=mat('#161d24'),red=mat('#a32635'),white=mat('#f1eee2');
  const profiles=[
    {x:-3.65,z:-1.9,angle:.65,build:.96,height:1.12,skin:'#c79c7e',hair:'#252a2a',style:0},
    {x:3.65,z:-1.9,angle:-.65,build:1.04,height:1.09,skin:'#b88a70',hair:'#292626',style:1},
    {x:0,z:3.15,angle:Math.PI,build:1,height:1.15,skin:'#c39c80',hair:'#464a49',style:2},
  ];
  return profiles.map(p=>{
    const root=new T.Group();root.name='remodel-referee';root.position.set(p.x,0,p.z);root.rotation.y=p.angle;root.scale.set(p.build,p.height,p.build);scene.add(root);
    const skin=mat(p.skin),hair=mat(p.hair),detail=mat('#534137');
    // Continuous tapered tailoring. No rectangular pelvis or shoulder balls.
    loft(root,[[.93,.158],[1.02,.169],[1.14,.158],[1.30,.185],[1.43,.201],[1.49,.184],[1.54,.112],[1.57,.061]],shirt,.75);
    loft(root,[[.86,.158],[.94,.175],[1.015,.169]],pants,.77);
    loft(root,[[1.008,.170],[1.026,.170]],black,.78);
    patch(root,[[-.022,1.012,.135],[.022,1.012,.135],[.022,1.037,.135],[-.022,1.037,.135]],mat('#858b89',.3));
    for(const sign of [-1,1]){
      const leg=new T.Group();leg.position.x=sign*.09;root.add(leg);
      loft(leg,[[.115,.052],[.20,.057],[.45,.066],[.57,.070],[.76,.078],[.95,.088]],pants,.88);
      link(leg,V(0,.07,.015),V(0,.18,.01),.048,.049,black);
      oval(leg,.08,[.70,.45,1.5],black,V(0,.038,.055));
      // Pressed crease has a restrained shadow rather than a black stripe.
      link(leg,V(0,.22,.055),V(0,.87,.075),.002,.002,mat('#777a7d'));
    }
    link(root,V(0,1.52,0),V(0,1.66,0),.052,.060,skin);
    const face=loft(root,[[1.635,.018],[1.65,.049],[1.68,.069],[1.73,.086],[1.79,.092],[1.84,.080],[1.875,.049],[1.888,.005]],skin,.91);
    face.name='referee-face';
    oval(root,.029,[.38,.73,.63],skin,V(0,1.755,.084));
    oval(root,.022,[.78,.3,.3],mat('#9b6e5c'),V(0,1.696,.071));
    for(const sign of [-1,1]){
      oval(root,.022,[.48,.88,.46],skin,V(sign*.09,1.755,0));
      oval(root,.012,[1,.37,.24],detail,V(sign*.039,1.78,.078));
      link(root,V(sign*.022,1.802,.078),V(sign*.056,1.804,.069),.004,.004,hair);
    }
    // Fitted hair cap follows the scalp; different fringe and parting profiles.
    const cap=add(root,new T.SphereGeometry(.094,28,16,0,Math.PI*2,0,1.40),hair,V(0,1.784,-.003));cap.scale.set(1,1.10,1.01);
    add(root,new T.SphereGeometry(.093,24,12,Math.PI,Math.PI,1.12,.64),hair,V(0,1.784,-.006));
    if(p.style!==0)oval(root,.048,[1.3,.35,.8],hair,V(p.style===1?-.035:.027,1.866,.034));
    for(let i=0;i<3;i++){const curve=new T.CatmullRomCurve3([V(-.058+i*.023,1.867,.033),V(-.025+i*.023,1.891,0),V(.005+i*.023,1.873,-.052)]);add(root,new T.TubeGeometry(curve,10,.0015,4,false),mat(p.style===2?'#646a67':'#383e3d'));}
    for(const sign of [-1,1])patch(root,[[sign*.012,1.566,.064],[sign*.062,1.549,.071],[sign*.046,1.492,.139],[sign*.008,1.525,.13]],shirt);
    patch(root,[[-.012,1.526,.166],[.012,1.526,.166],[.022,1.177,.158],[0,1.143,.158]],red);
    patch(root,[[0,1.143,.158],[-.022,1.177,.158],[-.012,1.526,.166],[0,1.526,.168]],red);
    oval(root,.018,[.75,.9,.3],red,V(0,1.53,.168));
    link(root,V(.008,1.06,.128),V(.008,1.47,.146),.002,.002,seam);
    for(const y of [1.10,1.23,1.36,1.46])oval(root,.005,[1,1,.4],seam,V(.008,y,.147));
    patch(root,[[.075,1.34,.141],[.135,1.335,.127],[.135,1.397,.127],[.075,1.402,.141]],seam);
    const insignia=oval(root,.022,[.8,1,.24],black,V(.108,1.385,.145));insignia.name='referee-badge';
    const flags={},redSign=p.x===0?-1:1;
    for(const [name,sign,color] of [['red',redSign,red],['white',-redSign,white]]){
      const arm=new T.Group();arm.position.set(sign*.167,1.465,0);root.add(arm);
      // Overlapping tapered sleeve cap stays inside the shoulder at every flag angle.
      const sleeve=loft(arm,[[-.254,.054],[-.18,.064],[-.07,.070],[.012,.062],[.038,.030]],shirt,.97);sleeve.rotation.z=sign*.12;sleeve.name='referee-sleeve-head';
      const elbow=V(sign*.026,-.26,.007),hand=V(sign*.024,-.495,.035);
      oval(arm,.043,[1,1,.95],skin,elbow);link(arm,elbow,hand,.040,.031,skin);
      oval(arm,.037,[.85,1.15,.77],skin,hand);
      for(let i=0;i<3;i++)link(arm,hand.clone().add(V(-.015+i*.010,-.004,.025)),hand.clone().add(V(-.015+i*.010,-.043,.025)),.005,.005,skin);
      const bottom=hand.clone().add(V(0,-.39,0));link(arm,hand,bottom,.006,.006,mat('#a68b62')).name='referee-flag-pole';
      const flag=patch(arm,[[hand.x,-.64,.035],[hand.x+.22,-.652,.042],[hand.x+.22,-.86,.036],[hand.x,-.85,.035]],color);flag.material.side=T.DoubleSide;flag.name='referee-flag-cloth';
      flags[name]=arm;
    }
    // Batch only fixed meshes; flag groups retain their animated pivots.
    return flags;
  });
}
