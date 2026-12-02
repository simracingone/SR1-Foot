/* Proposition automatique calculée à partir des données de la saison active. */
function bestTeamKey(){return `${activeTeam()?.id||''}:${activeSeasonId()}`;}
function bestTeamFormation(){const value=state.settings.bestTeamFormations?.[bestTeamKey()];return tacticalSystems[value]?value:'4-3-3';}
function bestTeamPoints(player,stat,role=player.position){
  const record=stat.wins+stat.draws*.5-stat.losses*.5+stat.matchesPlayed*.25;
  const fit=playerCanPlay(player,role),fitBonus=fit==='natural' ? 1 : fit==='secondary' ? 0.65 : fit==='compatible' ? 0.25 : -0.75;
  return (role==='G' ? record+stat.cleanSheets*2+stat.keeperWon-stat.keeperLost : record+stat.goals*2+stat.assists)+fitBonus;
}
function bestTeamHasEvidence(stat){return ['matchesPlayed','wins','draws','losses','goals','assists','cleanSheets','goalsConceded','keeperWon','keeperLost'].some(key=>Number(stat[key])>0);}
function bestTeamData(formation=bestTeamFormation()){
  const totals=stats(),slots=tacticalSlots(formation),assignments={},chosen=new Set();
  const playedIds=new Set(fixtures().filter(match=>match.status==='played').map(match=>match.id));
  const playedPositions=new Map();
  for(const record of state.formations.filter(item=>item.teamId===activeTeam()?.id&&(item.seasonId||'')===activeSeasonId()&&playedIds.has(item.matchId))){
    const saved=tacticalNormalize(record);
    for(const slot of tacticalSlots(saved.formation)){
      const id=saved.assignments[slot.id];if(!id)continue;
      if(!playedPositions.has(id))playedPositions.set(id,new Set());
      playedPositions.get(id).add(slot.role);
    }
  }
  const candidates=roster().filter(player=>bestTeamHasEvidence(totals.get(player.id))).map(player=>({player,stat:totals.get(player.id),points:bestTeamPoints(player,totals.get(player.id)),roles:new Set([primaryPosition(player),...secondaryPositions(player),...(playedPositions.get(player.id)||[])].map(role=>legacyPositions[role]||role).filter(role=>positions.includes(role)))})).filter(item=>item.roles.size);
  candidates.sort((a,b)=>b.points-a.points||b.stat.matchesPlayed-a.stat.matchesPlayed||label(a.player).localeCompare(label(b.player),'fr'));
  const slotOrder=[...slots].sort((a,b)=>positions.indexOf(a.role)-positions.indexOf(b.role));
  for(const slot of slotOrder){const eligible=candidates.filter(item=>!chosen.has(item.player.id)&&playerCanPlay(item.player,slot.role)!=='out').sort((a,b)=>bestTeamPoints(b.player,b.stat,slot.role)-bestTeamPoints(a.player,a.stat,slot.role)||b.stat.matchesPlayed-a.stat.matchesPlayed||label(a.player).localeCompare(label(b.player),'fr'));const pick=eligible[0];if(pick){assignments[slot.id]=pick.player.id;chosen.add(pick.player.id);}}
  const starters=candidates.filter(item=>chosen.has(item.player.id)).map(item=>{const selectedRole=slots.find(slot=>assignments[slot.id]===item.player.id)?.role;return {...item,selectedRole,points:bestTeamPoints(item.player,item.stat,selectedRole)};});
  return {formation,slots,assignments,candidates,starters};
}
function bestTeamReason(item){
  const s=item.stat;
  return item.selectedRole==='G'?`${s.matchesPlayed} matchs · ${s.cleanSheets} clean sheets · ${s.keeperWon} duels gagnés / ${s.keeperLost} perdus · ${s.wins} V · ${s.draws} N · ${s.losses} D`:`${s.matchesPlayed} matchs · ${s.goals} buts · ${s.assists} passes · ${s.wins} V · ${s.draws} N · ${s.losses} D`;
}
function bestTeamPage(){
  const result=bestTeamData(),byId=new Map(result.candidates.map(item=>[item.player.id,item]));
  const ordered=[...result.starters].sort((a,b)=>positions.indexOf(a.selectedRole)-positions.indexOf(b.selectedRole)||b.points-a.points);
  const slots=result.slots.map(slot=>{const pick=byId.get(result.assignments[slot.id]);return `<div class="tactical-slot ${tacticalRole({position:slot.role})} ${pick?'occupied':''}" style="left:${slot.x}%;top:${slot.y}%" title="${esc(slot.role)}">${pick?`<div class="tactical-pitch-player">${photo(pick.player.photo,label(pick.player),'tactical-pitch-photo')}<strong>${esc(label(pick.player))}</strong></div>`:`<span>＋</span><small>${esc(slot.role)}</small>`}</div>`}).join('');
  const players=ordered.map(item=>`<div class="best-team-player">${photo(item.player.photo,label(item.player),'best-team-photo')}<div><b>${esc(label(item.player))}</b><small>${esc(item.selectedRole)} · ${esc(bestTeamReason(item))}</small></div><strong title="Points indicatifs">${Number(item.points.toFixed(2))} <small>pts</small></strong></div>`).join('');
  return `${header('Équipe <span>type.</span>','Une proposition calculée avec les résultats et les statistiques de la saison active.','<button class="btn-secondary" data-best-team-studio>🎨 OUVRIR DANS LE STUDIO</button>')}<section class="panel best-team-controls"><label>Formation<select name="best-team-formation">${Object.keys(tacticalSystems).map(system=>`<option value="${esc(system)}" ${system===result.formation?'selected':''}>${esc(system)}</option>`).join('')}</select></label><div class="best-team-count"><span>PROPOSITION</span><strong>${ordered.length} / 11</strong><small>joueurs retenus</small></div><p>Le classement utilise le poste de la fiche et les placements enregistrés sur les matchs joués. Les emplacements restent libres quand les données manquent.</p></section><div class="best-team-layout"><section class="panel best-team-pitch-panel"><div class="panel-heading"><div><span class="panel-label">DISPOSITIF</span><h2>Terrain · ${esc(result.formation)}</h2></div></div><div class="tactical-pitch">${pitchArtwork()}${slots}</div></section><div class="best-team-side"><section class="panel best-team-list"><div class="panel-heading"><div><span class="panel-label">JOUEURS RETENUS</span><h2>Équipe proposée</h2></div><span class="list-count">${ordered.length} / 11</span></div>${players||'<p class="empty-inline">Aucune statistique disponible pour proposer un joueur. Renseigne les participations ou les statistiques dans les fiches.</p>'}</section><section class="panel best-team-method"><h3>Comment la proposition est calculée</h3><p><b>Joueurs :</b> 2 points par but, 1 par passe, 1 par victoire, 0,5 par nul, −0,5 par défaite et 0,25 par match joué.</p><p><b>Gardiens :</b> 2 points par clean sheet, 1 par duel gagné, −1 par duel perdu, plus le même bilan de matchs.</p><p>Les valeurs manuelles des fiches remplacent les calculs des rencontres. Ces points sont un indicateur simple pour aider le coach ; les cartons et les actions défensives non saisies ne sont pas utilisés. Les postes de la fiche et les placements des matchs joués sont pris en compte.</p></section></div></div>`;
}
content.addEventListener('change',async event=>{
  if(event.target.name!=='best-team-formation')return;
  event.stopImmediatePropagation();const formation=event.target.value;if(!tacticalSystems[formation])return;
  const settings={...state.settings,bestTeamFormations:{...state.settings.bestTeamFormations,[bestTeamKey()]:formation}};
  try{await window.stadium.write('settings',[settings]);state.settings=settings;render();}catch(error){console.error(error);message(`Impossible d’enregistrer la formation : ${error.message}`);render();}
},true);
content.addEventListener('click',event=>{
  if(!event.target.closest('[data-best-team-studio]'))return;
  event.stopImmediatePropagation();studioLayout='bestteam';page='studio';render();
},true);
