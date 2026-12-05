/* Shared Ryder Cup scorecard component; staged until event creation is enabled. */
(function(root){
 const valid=v=>v!==''&&v!=null&&Number.isInteger(Number(v))&&Number(v)>=1&&Number(v)<=30;
 function initialNine(holes,keys){return Array.from({length:9},(_,i)=>i+10).some(h=>keys.some(k=>valid(holes[h]?.[k]?.value)))||Array.from({length:9},(_,i)=>i+1).every(h=>keys.every(k=>holes[h]?.[k]?.consistent&&valid(holes[h][k].value)))?10:1;}
 function render(host,group,io){
  host.replaceChildren();
  const make=(tag,text,parent=host)=>{const e=document.createElement(tag);if(text)e.textContent=text;parent.append(e);return e;};
  const keys=group.players.map(p=>p.key),drafts={},dirty=new Set();
  for(let h=1;h<=18;h++){drafts[h]={};for(const k of keys){const v=group.holes[h]?.[k];drafts[h][k]=v?.value??'';if(v&&!v.consistent)dirty.add(h);}}
  let nine=initialNine(group.holes,keys),busy=false;
  const locked=group.matches.some(m=>m.posted||m.status==='completed');
  make('h3','Ryder Cup · Foursome '+(group.groupIndex+1));
  const links=make('div','');links.className='rr-nav';
  const status=make('p','');status.className='muted';
  const summary=make('div','');
  const nav=make('div','');nav.className='rr-nav';
  const table=make('table','');table.className='scorecard-table';
  const button=(parent,label,fn)=>{const b=make('button',label,parent);b.type='button';b.className='secondary';b.onclick=fn;return b;};
  const go=fn=>{if(busy||dirty.size){status.textContent='Save or resolve incomplete holes before switching.';return;}fn();};
  button(links,'Ryder Cup',()=>go(io.openEvent));
  for(const m of group.matches)button(links,['Better Ball','Singles 1','Singles 2'][m.matchIndex],()=>go(()=>io.openMatch(m.id)));
  for(const g of group.otherGroups||[])button(links,'Group '+(g.groupIndex+1),()=>go(()=>io.openGroup(g.groupIndex)));
  const front=button(nav,'Front 9',()=>{if(!busy){nine=1;draw();}});
  const back=button(nav,'Back 9',()=>{if(!busy){nine=10;draw();}});
  const retry=button(nav,'Retry unsaved holes',()=>flush());
  function update(){retry.hidden=!dirty.size||locked;host.querySelectorAll('button').forEach(b=>b.disabled=busy);table.querySelectorAll('input').forEach(i=>i.readOnly=busy||locked);}
  async function flush(){
   if(busy||locked)return;
   busy=true;update();
   try{
    for(const h of [...dirty].sort((a,b)=>a-b)){
     if(!keys.every(k=>valid(drafts[h][k])))continue;
     const snapshot=Object.fromEntries(keys.map(k=>[k,Number(drafts[h][k])]));
     const result=await io.save(h,snapshot);
     if(!result.ok){status.textContent='Hole '+h+' incomplete. Retry before continuing.';return;}
     dirty.delete(h);status.textContent='Hole '+h+' saved.';
    }
    if(io.summary){try{summary.textContent=await io.summary();}catch(e){status.textContent+=' Match status unavailable: '+e.message;}}
   }catch(e){status.textContent=e.message;}finally{busy=false;update();}
  }
  function draw(){
   table.replaceChildren();front.className=nine===1?'':'secondary';back.className=nine===10?'':'secondary';
   const header=table.insertRow();for(const label of ['Hole',...group.players.map(p=>p.shortName||p.name)])make('th',label,header);
   for(let h=nine;h<nine+9;h++){
    const row=table.insertRow(),th=make('th',String(h),row);make('small','Par '+(group.pars?.[h]??'—'),th).className='hole-par';
    for(const p of group.players){
     const input=make('input','',row.insertCell());input.type='number';input.min=1;input.max=30;input.inputMode='numeric';input.value=drafts[h][p.key];input.setAttribute('aria-label',p.name+' hole '+h);
     input.oninput=()=>{drafts[h][p.key]=input.value;dirty.add(h);retry.hidden=false;if(/^[1-9]$/.test(input.value)){const all=[...table.querySelectorAll('input')],next=all[all.indexOf(input)+1];if(next){next.focus();next.select();}}};
     input.onchange=()=>{if(keys.every(k=>valid(drafts[h][k])))flush();};
     input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();const all=[...table.querySelectorAll('input')],next=all[all.indexOf(input)+1];if(next){next.focus();next.select();}else input.blur();}};
    }
   }update();
  }
  status.textContent=locked?'A matchup is posted; shared editing is locked.':dirty.size?'Review inconsistent scores and retry affected holes.':'Enter four gross scores per hole.';
  draw();if(io.summary)Promise.resolve().then(()=>io.summary()).then(s=>summary.textContent=s).catch(()=>{summary.textContent='Match status unavailable.';});
 }
 root.RyderCupScorecard={render,initialNine};
})(globalThis);
