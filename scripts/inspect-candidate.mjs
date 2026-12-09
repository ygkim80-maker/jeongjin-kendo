import fs from 'node:fs';
const b=fs.readFileSync('public/models/candidates/mint-kendo-static.glb');
const length=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+length)),bin=28+length;
function accessor(id){const a=j.accessors[id],v=j.bufferViews[a.bufferView],offset=bin+(v.byteOffset||0)+(a.byteOffset||0);return a.componentType===5126?new Float32Array(b.buffer,b.byteOffset+offset,a.count*3):new Uint32Array(b.buffer,b.byteOffset+offset,a.count);}
const p=accessor(0),idx=accessor(3),count=p.length/3,parent=Array.from({length:count},(_,i)=>i),weld=new Map();
const find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
const union=(a,b)=>{parent[find(a)]=find(b);};
for(let i=0;i<count;i++){const key=[p[i*3],p[i*3+1],p[i*3+2]].map(v=>Math.round(v*1e5)).join(',');if(weld.has(key))union(i,weld.get(key));else weld.set(key,i);}
for(let i=0;i<idx.length;i+=3){union(idx[i],idx[i+1]);union(idx[i],idx[i+2]);}
const groups=new Map();for(let i=0;i<count;i++){const id=find(i);if(!groups.has(id))groups.set(id,{count:0,min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]});const g=groups.get(id);g.count++;for(let d=0;d<3;d++){g.min[d]=Math.min(g.min[d],p[i*3+d]);g.max[d]=Math.max(g.max[d],p[i*3+d]);}}
console.log(JSON.stringify([...groups.values()].sort((a,b)=>b.count-a.count).slice(0,12),null,2));
