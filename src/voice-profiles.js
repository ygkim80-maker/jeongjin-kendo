const female=/female|sunhi|sora|heami|유미|여성/i;
const male=/injoon|hyunsu|bongjin|민준|남성|(?:^|[^a-z])male(?:$|[^a-z])/i;
export function voiceProfile(voices,role='referee'){
 const korean=voices.filter(v=>v.lang?.toLowerCase().startsWith('ko'));
 const men=korean.filter(v=>male.test(v.name)&&!female.test(v.name));
 const neutral=korean.filter(v=>!female.test(v.name));
 const pool=men.length?men:neutral;
 const white=role==='fighter-white',fighter=role.startsWith('fighter');
 return {voice:pool[white&&pool.length>1?1:0]??null,rate:fighter?(white?1.25:1.15):1.55,pitch:fighter?(white?1.0:.90):.95,volume:1,identifiedMale:men.length>0};
}

export function fighterKiai(text){return ({머리:'머리이!',작은머리:'머리이!',큰머리:'머리이!',퇴격머리:'머리이!',손목:'손모옥!',허리:'허리이!',역허리:'허리이!',퇴격허리:'허리이!',찌름:'찌름!'})[text]??String(text).replace(/[.!?]+$/u,'')+'!';}
