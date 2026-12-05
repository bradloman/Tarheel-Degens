/* Setup UI only: no database writes until shared scoring is integrated. */
(function(root){
 function render(host, roster){
  const old=host._ryderState||{names:['Blue','Red'],slots:{},stakes:{},wager:'0'};
  host._ryderState=old;host.replaceChildren();
  const make=(tag,txt,parent=host)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;parent.append(e);return e;};
  make('h3','Ryder Cup setup');
  if(![4,8,12].includes(roster.length)){make('p','Select exactly 4, 8 or 12 players.');return;}
  const count=roster.length/4;
  const field=(parent,label,value,change,type='text')=>{const l=make('label',label,parent),i=make('input','',l);i.type=type;i.value=value;if(type==='number'){i.min='0';i.step='.01';}i.oninput=()=>change(i.value);return i;};
  const names=make('div','');names.className='match-fields-grid';
  old.names.forEach((n,i)=>field(names,'Team '+(i+1)+' name',n,v=>{old.names[i]=v;validate();}));
  const validIds=new Set(roster.map(p=>p.id));
  for(const key of Object.keys(old.slots))if(!validIds.has(key))delete old.slots[key];
  const slotList=Array.from({length:count*4},(_,i)=>String(i));
  const occupied=new Set();
  for(const p of roster){const v=old.slots[p.id];if(!slotList.includes(v)||occupied.has(v))delete old.slots[p.id];else occupied.add(v);}
  for(const p of roster)if(old.slots[p.id]===undefined){const v=slotList.find(x=>!occupied.has(x));old.slots[p.id]=v;occupied.add(v);}
  make('p','Assign each player a unique foursome, team and singles position. Matching singles positions play each other.');
  for(const p of roster){
   const l=make('label',p.name),s=make('select','',l);
   for(const v of slotList){const i=Number(v),o=make('option','Group '+(Math.floor(i/4)+1)+' · Team '+(Math.floor(i%4/2)+1)+' · Singles '+(i%2+1),s);o.value=v;}
   s.value=old.slots[p.id];s.onchange=()=>{const other=roster.find(x=>x.id!==p.id&&old.slots[x.id]===s.value);if(other)old.slots[other.id]=old.slots[p.id];old.slots[p.id]=s.value;render(host,roster);};
  }
  for(let g=0;g<count;g++){
   make('h3','Foursome '+(g+1));
   const labels=['Better Ball','Singles 1','Singles 2'];
   const grid=make('div','');grid.className='match-fields-grid';
   labels.forEach((label,i)=>{const key=g+':'+i;field(grid,label+' ($ per bet)',old.stakes[key]??'10',v=>{old.stakes[key]=v;validate();},'number');});
  }
  field(host,'Overall team wager ($ per person)',old.wager,v=>{old.wager=v;validate();},'number');
  const status=make('p','');status.className='muted';
  function validate(){try{const config=read(host,roster);root.RyderCupPlan.plan(config.groups,{},'preview',config.teamNames);status.textContent='Assignments valid · '+count*3+' Nassau matches · '+count*3+' Ryder Cup points. Setup preview only.';}catch(e){status.textContent=e.message;}}
  validate();
 }
 function read(host,roster){
  const s=host._ryderState;if(!s||![4,8,12].includes(roster.length))throw Error('Select 4, 8 or 12 players.');
  const money=v=>{if(String(v).trim()===''||!Number.isFinite(Number(v))||Number(v)<0||Math.abs(Number(v)*100-Math.round(Number(v)*100))>1e-7)throw Error('Enter valid dollar amounts.');return Number(v);};
  const teamNames=s.names.map(x=>x.trim());if(teamNames.some(x=>!x)||teamNames[0].toLowerCase()===teamNames[1].toLowerCase())throw Error('Enter two distinct team names.');
  const slots=Array(roster.length);for(const p of roster){const i=Number(s.slots[p.id]);if(!Number.isInteger(i)||i<0||i>=slots.length||slots[i])throw Error('Assign unique positions.');slots[i]=p.id;}
  return {teamNames,wager:money(s.wager),groups:Array.from({length:roster.length/4},(_,g)=>({blue:slots.slice(g*4,g*4+2),red:slots.slice(g*4+2,g*4+4),stakes:[0,1,2].map(i=>money(s.stakes[g+':'+i]??'10'))}))};
 }
 root.RyderCupSetup={render,read};
})(globalThis);
