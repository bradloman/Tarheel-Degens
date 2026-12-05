/* Database adapter for staged Ryder Cup creation. No live UI activation. */
(function(root){
 function metadata(row){try{return JSON.parse(row.notes||'{}').ryderCup||null;}catch{return null;}}
 async function create(config,settings,eventId,io){
  const plans=root.RyderCupPlan.plan(config.groups,settings,eventId,config.teamNames);
  const created=[];
  try{
   for(const p of plans){
    const meta=metadata(p.match);
    p.match.notes=JSON.stringify({ryderCup:{...meta,groupCount:config.groups.length,wager:config.wager}});
    const row=await io.createMatch(p.match);
    if(!row?.id)throw Error('Missing match ID');
    created.push(row.id);
    for(const key of p.players)await io.enroll(row.id,key);
    if(p.players.length===4)await io.assignTeams(row.id,p.teams);
   }
   return created;
  }catch(e){const failure=Error('Ryder Cup creation failed: '+e.message);failure.createdMatchIds=created;throw failure;}
 }
 function adapter(db,userId){
  const checked=r=>{if(r.error)throw r.error;return r.data;};
  return {
   async createMatch(row){return checked(await db.from('matches').insert(row).select().single());},
   async enroll(id,key){
    if(key.startsWith('directory:'))checked(await db.rpc('add_directory_player_to_match',{p_match:id,p_entry:key.slice(10)}));
    else if(key==='self'||key.startsWith('registered:'))checked(await db.rpc('add_registered_match_player',{p_match:id,p_player:key==='self'?userId:key.slice(11)}));
    else throw Error('Unknown player identity');
   },
   async assignTeams(id,teams){
    const registered=checked(await db.from('match_players').select('player_id').eq('match_id',id));
    const guests=checked(await db.from('guest_players').select('id,directory_entry_id').eq('match_id',id));
    const rows=teams.map(({player,team})=>{
     const player_id=player==='self'?userId:player.startsWith('registered:')?player.slice(11):null;
     const guest_id=player.startsWith('directory:')?guests.find(g=>g.directory_entry_id===player.slice(10))?.id:null;
     if((player_id&&!registered.some(p=>p.player_id===player_id))||(!player_id&&!guest_id))throw Error('Cannot resolve team member');
     return {match_id:id,team_number:team,player_id,guest_id:guest_id||null};
    });
    if(new Set(rows.map(r=>r.player_id||r.guest_id)).size!==4)throw Error('Duplicate team member');
    checked(await db.from('match_team_players').upsert(rows,{onConflict:'match_id,player_key'}));
   }
  };
 }
 async function load(db,anchor){
  const m=metadata(anchor);if(!m?.eventId)throw Error('Missing Ryder Cup event');
  const r=await db.from('matches').select('*').eq('created_by',anchor.created_by).eq('match_date',anchor.match_date).eq('game_type','nassau');
  if(r.error)throw r.error;
  const rows=(r.data||[]).filter(x=>metadata(x)?.eventId===m.eventId).sort((a,b)=>metadata(a).groupIndex-metadata(b).groupIndex||metadata(a).matchIndex-metadata(b).matchIndex);
  if(![1,2,3].includes(m.groupCount)||rows.length!==m.groupCount*3||rows.some((x,i)=>{const k=metadata(x);return k.groupIndex!==Math.floor(i/3)||k.matchIndex!==i%3||k.groupCount!==m.groupCount||Number(x.player_count)!==(i%3===0?4:2)||Number(x.hole_count)!==18||x.course_id!==anchor.course_id||x.tee_id!==anchor.tee_id;}))throw Error('Incomplete or inconsistent Ryder Cup event');
  return rows;
 }
 root.RyderCupData={metadata,create,adapter,load};
})(globalThis);
