const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export const MEN_DURATION=2.6;
export function sampleMen(seconds){
  const t=Math.max(0,Math.min(MEN_DURATION,seconds));
  const raise=ease(t/.65),cut=ease((t-.65)/.23),recover=ease((t-1.55)/.8);
  const travel=ease((t-.6)/.4)*(1-recover);
  return {phase:t<.65?'들어 올리기':t<.88?'타격':t<1.25?'왼발 끌어오기':t<1.55?'잔심':t<2.35?'중단 복귀':'준비',
    lift:raise*(1-cut)*(1-recover),finish:cut*(1-recover),lean:travel*.012,body:travel*.09,
    right:travel*.15,left:ease((t-.88)/.32)*.15*(1-recover),
    rightLift:Math.sin(Math.PI*ease((t-.6)/.28))*.018*(1-recover),
    leftLift:Math.sin(Math.PI*ease((t-.88)/.32))*.008*(1-recover),contact:t>=.86&&t<.98};
}
