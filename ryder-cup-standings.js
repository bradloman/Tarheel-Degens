/* Team standings use only the overall 18-hole net match. */
(function(root){
 function result(match){
  const {players,holes,strokeIndices}=match;
  if(![2,4].includes(players.length)||players.some(p=>!Number.isInteger(p.handicap)||![1,2].includes(p.team))||players.filter(p=>p.team===1).length!==players.length/2)throw Error('Invalid match handicaps or teams');
  const base=Math.min(...players.map(p=>p.handicap));
  let lead=0,played=0;
  for(let h=1;h<=18;h++){
   const si=strokeIndices[h],scores=holes[h];
   if(!Number.isInteger(si)||si<1||si>18||!scores||players.some(p=>!Number.isInteger(scores[p.key])||scores[p.key]<1||scores[p.key]>30))break;
   const net=p=>{const d=p.handicap-base;return scores[p.key]-Math.floor(d/18)-(si<=d%18?1:0);};
   const a=Math.min(...players.filter(p=>p.team===1).map(net)),b=Math.min(...players.filter(p=>p.team===2).map(net));
   lead+=Math.sign(b-a);played=h;
   if(Math.abs(lead)>18-h)break;
  }
  return {lead,played,remaining:18-played,closed:played===18||Math.abs(lead)>18-played,winner:Math.sign(lead)};
 }
 function standings(results){
  const secured={blue:0,red:0},projected={blue:0,red:0};let remaining=0;
  function add(t,w){t.blue+=w>0?1:w===0?.5:0;t.red+=w<0?1:w===0?.5:0;}
  for(const r of results){if(r.closed)add(secured,r.winner);else remaining++;add(projected,r.winner);}
  return {secured,projected,remaining,total:results.length};
 }
 root.RyderCupStandings={result,standings};
})(globalThis);
