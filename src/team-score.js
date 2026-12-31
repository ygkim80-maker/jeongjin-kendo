export const SCORE_GLYPH={men:'ㅁ',smallMen:'ㅁ',hikiMen:'ㅁ',kote:'ㅅ',do:'ㅎ',hikiDo:'ㅎ',gyakuDo:'ㅎ',tsuki:'ㅉ',penalty:'ㅂ',win:'■'};
export function teamPointTotal(match,side){return match.teamPoints[side]+(match.finished?0:match[side].score);}
export function teamResultText(match,side){return `${match.teamScore[side]} (${teamPointTotal(match,side)})`;}
export function scoreRecords(points,sequence,side){
  return points.map((zone,i)=>({zone,symbol:SCORE_GLYPH[zone]??'·',first:i===0&&sequence[0]?.side===side}));
}
