/* Classement manuel, isolé par équipe et saison. Les calculs restent automatiques. */
function standingContext(){return {teamId:activeTeam()?.id||'',seasonId:activeSeasonId()}}
function syncStandingFromMatches(record){
  if(!record||!activeTeam())return false;
  if(record.source==='official')return false;
  const teamId=activeTeam().id, own=ownClub();
  const matches=state.matches.filter(match=>match.teamId===teamId&&(match.seasonId||'')===activeSeasonId()&&match.competition==='Championnat'&&match.status==='played'&&Number.isInteger(match.homeScore)&&Number.isInteger(match.awayScore));
  if(!matches.length)return false;
  const existing=new Map((record.rows||[]).map(row=>[row.clubId,row]));
  const derived=new Map();
  const makeRow=clubId=>derived.get(clubId)||{clubId,wins:0,draws:0,losses:0,goalsFor:0,goalsAgainst:0,form:[]};
  const addResult=(clubId,goalsFor,goalsAgainst)=>{const row=makeRow(clubId);row.goalsFor+=goalsFor;row.goalsAgainst+=goalsAgainst;if(goalsFor>goalsAgainst){row.wins++;row.form.push('W')}else if(goalsFor===goalsAgainst){row.draws++;row.form.push('D')}else{row.losses++;row.form.push('L')}derived.set(clubId,row)};
  for(const match of matches){addResult(match.homeClubId,match.homeScore,match.awayScore);addResult(match.awayClubId,match.awayScore,match.homeScore)}
  const nextRows=[...derived.values()].map(row=>({...row,form:row.form.slice(-5)}));
  for(const row of existing.values())if(!derived.has(row.clubId)&&club(row.clubId))nextRows.push(row);
  const changed=JSON.stringify(record.rows)!==JSON.stringify(nextRows);
  if(changed)record.rows=nextRows;
  return changed;
}
function standingRecord(create=true){
  const context=standingContext();let record=state.standings.find(item=>item.teamId===context.teamId&&(item.seasonId||'')===context.seasonId);
  if(!record&&create&&context.teamId){record={id:crypto.randomUUID(),...context,name:'Championnat',rows:[{clubId:ownClub(),wins:0,draws:0,losses:0,goalsFor:0,goalsAgainst:0,form:[]}],createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};state.standings.push(record)}
  if(record&&!record.rows.some(row=>row.clubId===ownClub()))record.rows.unshift({clubId:ownClub(),wins:0,draws:0,losses:0,goalsFor:0,goalsAgainst:0,form:[]});
  if(record)syncStandingFromMatches(record);
  return record;
}
function standingNumbers(row){
  const wins=Math.max(0,Number(row.wins)||0),draws=Math.max(0,Number(row.draws)||0),losses=Math.max(0,Number(row.losses)||0),goalsFor=Math.max(0,Number(row.goalsFor)||0),goalsAgainst=Math.max(0,Number(row.goalsAgainst)||0);
  return {wins,draws,losses,goalsFor,goalsAgainst,played:wins+draws+losses,difference:goalsFor-goalsAgainst,points:wins*3+draws};
}
function standingRows(record){return (record?.rows||[]).map(row=>({...row,...standingNumbers(row)})).filter(row=>club(row.clubId)).sort((a,b)=>b.points-a.points||(record?.source==='official'&&Number.isInteger(a.officialRank)&&Number.isInteger(b.officialRank)?a.officialRank-b.officialRank:0)||b.difference-a.difference||b.goalsFor-a.goalsFor||a.goalsAgainst-b.goalsAgainst||(club(a.clubId)?.name||'').localeCompare(club(b.clubId)?.name||'','fr'))}
function standingFormDots(row){
  const form=Array.isArray(row.form)?row.form.slice(-5):[],filled=[...Array(Math.max(0,5-form.length)).fill(''),...form];
  return filled.map((result,index)=>`<button type="button" class="standing-form-dot ${result==='W'?'win':result==='D'?'draw':result==='L'?'loss':'empty'}" data-standing-form="${esc(row.clubId)}:${index}" title="Cliquer pour changer">${result==='W'?'✓':result==='D'?'−':result==='L'?'×':'·'}</button>`).join('');
}
async function saveStandings(){const record=standingRecord();if(record)record.updatedAt=new Date().toISOString();await window.stadium.write('standings',state.standings)}
function standingZones(record,count){
  if(activeTeam()?.id==='team-fcbj-fanion-n2'&&count===14)return [
    {from:1,to:1,kind:'promotion',label:'Promotion en N1'},
    {from:11,to:11,kind:'risk',label:'Relégation possible · moins bon 11e des groupes'},
    {from:12,to:14,kind:'relegation',label:'Relégation en R1'}
  ];
  if(activeTeam()?.level==='Ligue 1'&&count===18)return [
    {from:1,to:3,kind:'europe',label:'Ligue des champions'},
    {from:4,to:4,kind:'qualifying',label:'Qualification Ligue des champions'},
    {from:5,to:6,kind:'europe',label:'Places européennes · selon Coupe de France'},
    {from:16,to:16,kind:'risk',label:'Barrage de maintien'},
    {from:17,to:18,kind:'relegation',label:'Relégation en Ligue 2'}
  ];
  return [];
}
function standingZoneLegend(zones){return zones.length?'<div class="standing-zone-legend">'+zones.map(zone=>'<span><i class="standing-zone-key '+zone.kind+'"></i>'+zone.from+(zone.to===zone.from?'':'–'+zone.to)+' : '+esc(zone.label)+'</span>').join('')+'<small>Positions provisoires · sous réserve des décisions fédérales.</small></div>':''}
function standingsPage(){
  const record=standingRecord(),rows=standingRows(record),existing=new Set(record?.rows.map(row=>row.clubId)||[]),available=state.clubs.filter(item=>!existing.has(item.id)).sort((a,b)=>a.name.localeCompare(b.name,'fr'));
  const zones=standingZones(record,rows.length);
  const teamButtons=state.teams.map(team=>`<button type="button" class="standing-team-chip ${team.id===activeTeam()?.id?'active':''}" data-team="${esc(team.id)}">${logo(club(team.clubId),'standing-team-logo')}<span><b>${esc(team.name)}</b><small>${esc(club(team.clubId)?.name||'Club')} · ${esc(team.category||'Catégorie libre')}</small></span>${team.id===activeTeam()?.id?'<i>✓</i>':''}</button>`).join('');
  const tableRows=rows.map((row,index)=>{const item=club(row.clubId),own=row.clubId===ownClub(),source=record.rows.find(entry=>entry.clubId===row.clubId),zone=zones.find(item=>index+1>=item.from&&index+1<=item.to);return `<tr class="${own?'standing-own-row':''} ${zone?'standing-zone-'+zone.kind:''}" title="${esc(zone?.label||'')}"><td><span class="standing-rank ${zone?zone.kind:''}">${index+1}</span></td><td><div class="standing-club">${logo(item,'standing-club-logo')}<span><b>${esc(item.name)}</b>${own?`<small>${esc(activeTeam()?.name||'Notre équipe')}</small>`:''}</span></div></td><td class="standing-calculated">${row.played}</td>${[['wins','G'],['draws','N'],['losses','P']].map(([key,title])=>`<td><input class="standing-number" type="number" min="0" value="${source[key]??0}" data-standing-value="${esc(row.clubId)}:${key}" aria-label="${title} ${esc(item.name)}"></td>`).join('')}<td><input class="standing-number" type="number" min="0" value="${source.goalsFor??0}" data-standing-value="${esc(row.clubId)}:goalsFor" aria-label="Buts pour ${esc(item.name)}"></td><td><input class="standing-number" type="number" min="0" value="${source.goalsAgainst??0}" data-standing-value="${esc(row.clubId)}:goalsAgainst" aria-label="Buts contre ${esc(item.name)}"></td><td class="standing-difference ${row.difference>0?'positive':row.difference<0?'negative':''}">${row.difference>0?'+':''}${row.difference}</td><td class="standing-points">${row.points}</td><td><div class="standing-form">${standingFormDots(source)}</div></td><td>${own?'<span class="standing-locked" title="Équipe gérée">◆</span>':`<button type="button" class="standing-remove" data-standing-remove="${esc(row.clubId)}" title="Retirer ce club">×</button>`}</td></tr>`}).join('');
  return `${header('Classement <span>du championnat.</span>','Un classement indépendant pour chaque équipe et chaque saison.', '<button class="btn-primary" data-standing-save>💾 ENREGISTRER</button>')}<section class="panel standing-team-panel"><div class="standing-panel-heading"><div><span class="panel-label">ÉQUIPE CONCERNÉE</span><h2>Choisir le classement à afficher</h2></div><span class="standing-season">📅 ${esc(activeSeasonName())}</span></div><div class="standing-team-list">${teamButtons}</div></section><section class="panel standing-editor"><div class="standing-editor-head"><label><span>Nom de la compétition</span><input name="standing-name" value="${esc(record?.name||'Championnat')}" placeholder="Ex. Championnat D5"></label><div class="standing-add-club"><label><span>Ajouter un club participant</span><select name="standing-club"><option value="">Choisir un club adverse</option>${available.map(item=>`<option value="${esc(item.id)}">${esc(item.name)}</option>`).join('')}</select></label><button type="button" data-standing-add ${available.length?'':'disabled'}>＋ AJOUTER</button></div><div class="standing-help"><b>Calcul automatique depuis les rencontres renseignées</b><span>Classement partiel · MJ = G + N + P · DB = BP − BC · Pts = 3 × G + N</span></div></div>${standingZoneLegend(zones)}<div class="standing-table-wrap"><table class="standing-table"><thead><tr><th>#</th><th>CLUB</th><th title="Matchs joués">MJ</th><th title="Gagnés">G</th><th title="Nuls">N</th><th title="Perdus">P</th><th title="Buts pour">BP</th><th title="Buts contre">BC</th><th title="Différence de buts">DB</th><th>PTS</th><th>5 DERNIERS</th><th></th></tr></thead><tbody>${tableRows}</tbody></table></div><footer class="standing-legend"><span><i class="standing-form-dot win">✓</i> Victoire</span><span><i class="standing-form-dot draw">−</i> Nul</span><span><i class="standing-form-dot loss">×</i> Défaite</span><span>Clique sur une pastille pour modifier la série.</span></footer></section>`;
}
content.addEventListener('change',async event=>{
  const value=event.target.dataset.standingValue;if(value){const [clubId,key]=value.split(':'),record=standingRecord(),row=record.rows.find(item=>item.clubId===clubId);if(row){row[key]=Math.max(0,Number(event.target.value)||0);await saveStandings();render()}return}
  if(event.target.name==='standing-name'){standingRecord().name=event.target.value.trim()||'Championnat';await saveStandings()}
},true);
content.addEventListener('click',async event=>{
  const button=event.target.closest('button');if(!button)return;
  if(button.hasAttribute('data-standing-save')){event.stopImmediatePropagation();await saveStandings();message('Classement enregistré.');return}
  if(button.hasAttribute('data-standing-add')){event.stopImmediatePropagation();const select=content.querySelector('[name="standing-club"]'),clubId=select?.value;if(!clubId)return;const record=standingRecord();if(!record.rows.some(row=>row.clubId===clubId))record.rows.push({clubId,wins:0,draws:0,losses:0,goalsFor:0,goalsAgainst:0,form:[]});await saveStandings();render();return}
  if(button.dataset.standingRemove){event.stopImmediatePropagation();const record=standingRecord();record.rows=record.rows.filter(row=>row.clubId!==button.dataset.standingRemove);await saveStandings();render();return}
  if(button.dataset.standingForm){event.stopImmediatePropagation();const [clubId,indexText]=button.dataset.standingForm.split(':'),index=Number(indexText),row=standingRecord().rows.find(item=>item.clubId===clubId);if(!row)return;const form=Array.isArray(row.form)?row.form.slice(-5):[];while(form.length<5)form.unshift('');form[index]={'':'W',W:'D',D:'L',L:''}[form[index]];row.form=form;await saveStandings();render()}
},true);
