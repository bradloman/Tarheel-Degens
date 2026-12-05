/* Route a foursome's gross scores to its three ordinary Nassau matches. */
(function(root){
 function route(matches,scores,hole){
  if(!Number.isInteger(hole)||hole<1||hole>18)throw Error('Invalid hole');
  const keys=Object.keys(scores);
  if(keys.length!==4||keys.some(k=>!Number.isInteger(scores[k])||scores[k]<1||scores[k]>30))throw Error('Enter four valid gross scores');
  if(!Array.isArray(matches)||matches.length!==3)throw Error('Expected three Nassau matches');
  const sorted=[...matches].sort((a,b)=>a.matchIndex-b.matchIndex);
  const ids=new Set(),singles=new Set(),writes=[];
  for(let i=0;i<3;i++){
   const m=sorted[i];
   if(m.matchIndex!==i||!m.id||ids.has(m.id)||m.players?.length!==(i===0?4:2)||m.posted)throw Error('Invalid or posted match');
   ids.add(m.id);
   const local=new Set();
   for(const p of m.players){
    if(!keys.includes(p.key)||local.has(p.key)||!p.id||!['registered','guest'].includes(p.kind))throw Error('Invalid roster identity');
    local.add(p.key);
    if(i>0){if(singles.has(p.key))throw Error('Duplicate singles player');singles.add(p.key);}
    writes.push({matchId:m.id,playerId:p.id,kind:p.kind,hole,gross:scores[p.key]});
   }
  }
  if(singles.size!==4)throw Error('Incomplete singles pairings');
  return writes;
 }
 async function save(matches,scores,hole,db,userId){
  if(!userId)throw Error('Missing saving user');
  const writes=route(matches,scores,hole),confirmed=[],failed=[];
  for(const w of writes){
   const guest=w.kind==='guest';
   try{
    const r=await db.from(guest?'guest_hole_scores':'hole_scores').upsert({match_id:w.matchId,[guest?'guest_id':'player_id']:w.playerId,hole_number:w.hole,gross_strokes:w.gross,saved_by:userId},{onConflict:guest?'guest_id,hole_number':'match_id,player_id,hole_number'}).select('gross_strokes').single();
    if(r.error)throw r.error;
    if(Number(r.data?.gross_strokes)!==w.gross)throw Error('Score write not confirmed');
    confirmed.push(w);
   }catch(e){failed.push({...w,message:e?.message||String(e)});}
  }
  return {ok:failed.length===0,confirmed,failed};
 }
 function reconcile(values){
  if(values.length!==2)throw Error('Expected two score copies');
  const [a,b]=values;
  return {value:a??b??'',consistent:(a??null)===(b??null)};
 }
 const api={route,save,reconcile};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RyderCupScores=api;
})(globalThis);
