/* Ryder Cup orchestration: ordinary Nassau matches, overall results only for team points. */
(function(root){
  function plan(groups, settings, eventId, teamNames=['Blue','Red']){
    if(!eventId || !Array.isArray(groups) || ![1,2,3].includes(groups.length)) throw Error('Select 4, 8 or 12 players.');
    const seen=new Set();
    return groups.flatMap((g,groupIndex)=>{
      if(!Array.isArray(g.blue)||!Array.isArray(g.red)||g.blue.length!==2||g.red.length!==2) throw Error('Each foursome requires two players from each team.');
      for(const p of [...g.blue,...g.red]){
        if(typeof p!=='string'||!p||seen.has(p)) throw Error('Every player must be distinct.');
        seen.add(p);
      }
      if(!Array.isArray(g.stakes)||g.stakes.length!==3||g.stakes.some(s=>!Number.isFinite(s)||s<0||Math.abs(s*100-Math.round(s*100))>1e-7)) throw Error('Enter three valid Nassau stakes per foursome.');
      const pairs=[[g.blue,g.red],[[g.blue[0]],[g.red[0]]],[[g.blue[1]],[g.red[1]]]];
      return pairs.map(([blue,red],matchIndex)=>({
        players:[...blue,...red], teams:[...blue.map(player=>({player,team:1})),...red.map(player=>({player,team:2}))],
        match:{...settings,game_type:'nassau',hole_count:18,player_count:blue.length+red.length,stake:g.stakes[matchIndex],
          notes:JSON.stringify({ryderCup:{eventId,groupIndex,matchIndex,teamNames,blue,red}})}
      }));
    });
  }
  function points(results){
    const totals={blue:0,red:0,remaining:0};
    for(const result of results){
      if(!result.closed){totals.remaining++;continue;}
      if(![-1,0,1].includes(result.winner)) throw Error('Invalid overall match result.');
      totals.blue+=result.winner===1?1:result.winner===0?.5:0;
      totals.red+=result.winner===-1?1:result.winner===0?.5:0;
    }
    return totals;
  }
  const api={plan,points};
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
  else root.RyderCupPlan=api;
})(typeof globalThis!=='undefined'?globalThis:this);
