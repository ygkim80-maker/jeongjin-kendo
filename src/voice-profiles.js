const female=/female|sunhi|sora|heami|유미|여성/i;
const male=/injoon|hyunsu|bongjin|민준|남성|(?:^|[^a-z])male(?:$|[^a-z])/i;
export function voiceProfile(voices,role='referee'){
 const korean=voices.filter(v=>v.lang?.toLowerCase().startsWith('ko'));
 const men=korean.filter(v=>male.test(v.name)&&!female.test(v.name));
 const neutral=korean.filter(v=>!female.test(v.name));
 const pool=men.length?men:neutral;
 const white=role==='fighter-white',fighter=role.startsWith('fighter');
 return {voice:pool[white&&pool.length>1?1:0]??null,rate:fighter?(white?1.48:1.35):1.55,pitch:fighter?(white?.95:.78):.95,volume:1,identifiedMale:men.length>0};
}
