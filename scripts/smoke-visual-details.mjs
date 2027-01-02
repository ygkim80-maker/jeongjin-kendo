import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {join} from 'node:path';import {tmpdir} from 'node:os';import {mkdir,writeFile} from 'node:fs/promises';
const require=createRequire(import.meta.url),{chromium}=require(join(tmpdir(),'jeongjin-smoke-tools/node_modules/playwright'));
const output='artifacts/smoke-v2.1.20',browser=await chromium.launch({headless:true}),page=await browser.newPage({serviceWorkers:'block',viewport:{width:1400,height:950}}),errors=[],checks=[];page.on('pageerror',e=>errors.push(e.message));await mkdir(output,{recursive:true});
await page.route(/\/src\/main\.js(?:\?.*)?$/,async route=>{const r=await route.fetch();await route.fulfill({response:r,body:await r.text()+'\nwindow.__visual={match,dojo,pause:()=>{paused=true;}};'});});
try{
await page.goto(process.env.SMOKE_URL??'http://127.0.0.1:4206/',{waitUntil:'networkidle'});await page.waitForFunction(()=>window.__visual?.dojo.characterStatus==='ready');await page.click('#start');await page.click('#settings-toggle');await page.selectOption('#opponent-uniform','navy');await page.click('#settings-close');await page.waitForTimeout(500);await page.evaluate(()=>window.__visual.pause());
for(const kind of (process.env.DETAIL_KINDS?.split(',')??['referee-lowered','referee-raised','waiting-front','waiting-back','red-ribbon','white-ribbon'])){
await page.evaluate(kind=>{const {dojo:d}=window.__visual;d.player.root.visible=false;d.ai.root.visible=false;let root,offset,target;
 if(kind.startsWith('referee')){root=d.referees[1].red.parent;d.referees[1].red.rotation.z=kind.endsWith('raised')?Math.PI:0;offset=[1.4,1.6,4];target=1.35;}
 else if(kind.startsWith('waiting')){root=d.arena.teammates.find(p=>p.side===1&&!p.coach&&!p.sideWaiting&&p.index===1).root;offset=[.9,1.5,kind.endsWith('back')?-3.3:3.3];target=1.25;}
 else{const f=kind==='red-ribbon'?d.ai:d.player;f.root.visible=true;root=f.root;offset=[.35,2,-2.2];target=1.8;}
 const p=root.position,angle=root.rotation.y;d.beforeRender=()=>{d.camera.position.set(p.x+offset[0]*Math.cos(angle)+offset[2]*Math.sin(angle),offset[1],p.z-offset[0]*Math.sin(angle)+offset[2]*Math.cos(angle));d.camera.lookAt(p.x,target,p.z);};
},kind);await page.waitForTimeout(300);await page.screenshot({path:output+'/'+kind+'.png',timeout:25000});checks.push(kind+' screenshot captured');}
const facts=await page.evaluate(()=>{const d=window.__visual.dojo;return {actors:d.characters.adapters.map(a=>{const r=a.rig.head.b.children.find(o=>o.name.startsWith('competitor-ribbon'));return {side:a.fighter.side,hakama:a.rig.hakama.material.color.getHexString(),marker:r.userData.competitorFlag,pieces:r.children.length,emissive:r.children[0].material.emissive.getHex(),thickness:r.children[0].geometry.type};})};});
assert.ok(facts.actors.every(a=>a.hakama==='172a45'&&a.pieces===1&&a.emissive===0));assert.deepEqual(facts.actors.map(a=>a.marker),['white','red']);assert.deepEqual(errors,[]);await writeFile(output+'/visual-report.json',JSON.stringify({checks,errors,facts},null,2));console.log(JSON.stringify({checks,errors,facts},null,2));
}finally{await browser.close();}
