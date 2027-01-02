import test from 'node:test';import assert from 'node:assert/strict';import {voiceProfile,fighterKiai} from '../src/voice-profiles.js';
test('both fighters select male voices instead of explicitly female voices',()=>{const v=[{name:'Microsoft SunHi Female',lang:'ko-KR'},{name:'Microsoft InJoon',lang:'ko-KR'},{name:'Hyunsu Male',lang:'ko-KR'}];assert.equal(voiceProfile(v,'fighter-blue').voice,v[1]);assert.equal(voiceProfile(v,'fighter-white').voice,v[2]);});
test('one male voice retains distinct team pitch and tempo without raising the blue voice',()=>{const v=[{name:'Microsoft InJoon',lang:'ko-KR'}],a=voiceProfile(v,'fighter-blue'),b=voiceProfile(v,'fighter-white');assert.equal(a.voice,b.voice);assert.notEqual(a.pitch,b.pitch);assert.notEqual(a.rate,b.rate);assert.ok(a.pitch<1&&b.pitch<=1);});
test('female is not falsely matched as male and unknown devices remain explicit',()=>{const p=voiceProfile([{name:'Korean Female',lang:'ko-KR'}],'fighter-blue');assert.equal(p.voice,null);assert.equal(p.identifiedMale,false);});

test('head-cut variants use a short kiai instead of reading a technique label',()=>{for(const label of ['머리','큰머리','작은머리','퇴격머리'])assert.equal(fighterKiai(label),'머리!');assert.equal(fighterKiai('허리'),'허리!');});

test('both fighter calls use a brisk tempo',()=>{for(const side of ['fighter-blue','fighter-white'])assert.ok(voiceProfile([],side).rate>=1.6);});
