/* Proposition automatique calculée à partir des données de la saison active. */
function bestTeamKey(){return `${activeTeam()?.id||''}:${activeSeasonId()}`;}
function bestTeamFormation(){const value=state.settings.bestTeamFormations?.[bestTeamKey()];return tacticalSystems[value]?value:'4-3-3';}
function bestTeamPoints(player,stat,role=player.position){
  const record=stat.wins+stat.draws*.5-stat.losses*.5+stat.matchesPlayed*.25;
  const fit=playerCanPlay(player,role),fitBonus=fit==='natural' ? 1 : fit==='secondary' ? 0.65 : fit==='compatible' ? 0.25 : -0.75;
  return (role==='G' ? record+stat.cleanSheets*2+stat.keeperWon-stat.keeperLost : record+stat.goals*2+stat.assists)+fitBonus;
}
function bestTeamHasEvidence(stat){return ['matchesPlayed','wins','draws','losses','goals','assists','cleanSheets','goalsConceded','keeperWon','keeperLost'].some(key=>Number(stat[key])>0);}
function bestTeamFit(item, role) {
  const fit = playerCanPlay(item.player, role);
  return fit === 'out' && item.playedRoles.has(role) ? 'secondary' : fit;
}

function bestTeamAssignments(slots, candidates) {
  // One bit per position. Each player can extend an assignment only once.
  const size = 1 << slots.length;
  const scores = new Float64Array(size).fill(-Infinity);
  const paths = Array(size);
  const fitScores = { natural: 330, secondary: 230, compatible: 130, out: 0 };
  const hasKeeper = candidates.some(item => bestTeamFit(item, 'G') !== 'out');
  scores[0] = 0;
  for (const item of candidates) {
    const weights = slots.map(slot => {
      const fit = bestTeamFit(item, slot.role);
      if (slot.role === 'G' && hasKeeper && fit === 'out') return -Infinity;
      const points = Math.max(-35, Math.min(110, bestTeamPoints(item.player, item.stat, slot.role)));
      return 10000 + fitScores[fit] + (slot.role === 'G' ? 100 : 0) +
        (item.hasStats ? 45 : 0) + points;
    });
    for (let mask = size - 1; mask >= 0; mask--) {
      if (!Number.isFinite(scores[mask])) continue;
      for (let index = 0; index < slots.length; index++) {
        const bit = 1 << index;
        if (mask & bit) continue;
        const next = mask | bit, score = scores[mask] + weights[index];
        if (score <= scores[next]) continue;
        scores[next] = score;
        paths[next] = { index, id: item.player.id, previous: paths[mask] };
      }
    }
  }
  const best = scores.reduce((selected, score, index) => score > scores[selected] ? index : selected, 0);
  const assignments = {};
  for (let step = paths[best]; step; step = step.previous) assignments[slots[step.index].id] = step.id;
  return assignments;
}

function bestTeamData(formation=bestTeamFormation()){
  const totals=stats(),slots=tacticalSlots(formation);
  const playedIds=new Set(fixtures().filter(matchCountsForPlayers).map(match=>match.id));
  const playedPositions=new Map();
  for(const record of state.formations.filter(item=>item.teamId===activeTeam()?.id&&(item.seasonId||'')===activeSeasonId()&&playedIds.has(item.matchId))){
    const saved=tacticalNormalize(record);
    for(const slot of tacticalSlots(saved.formation)){
      const id=saved.assignments[slot.id];if(!id)continue;
      if(!playedPositions.has(id))playedPositions.set(id,new Set());
      playedPositions.get(id).add(slot.role);
    }
  }
  const candidates=roster().map(player=>{
    const stat=totals.get(player.id);
    return {player, stat, points:bestTeamPoints(player,stat), hasStats:bestTeamHasEvidence(stat), playedRoles:playedPositions.get(player.id)||new Set()};
  });
  candidates.sort((a,b)=>b.points-a.points||b.stat.matchesPlayed-a.stat.matchesPlayed||label(a.player).localeCompare(label(b.player),'fr'));
  const assignments=bestTeamAssignments(slots,candidates);
  const byId=new Map(candidates.map(item=>[item.player.id,item]));
  const starters=slots.filter(slot=>assignments[slot.id]).map(slot=>{
    const item=byId.get(assignments[slot.id]);
    return {...item,selectedRole:slot.role,fit:bestTeamFit(item,slot.role),points:bestTeamPoints(item.player,item.stat,slot.role)};
  });
  return {formation,slots,assignments,candidates,starters};
}
function bestTeamPerformance(item) {
  if (!item.hasStats) return '<small>Statistiques à renseigner</small>';
  const s = item.stat;
  const metrics = item.selectedRole === 'G'
    ? [['🛡', s.cleanSheets, 'Sans but encaissé', 'match'], ['🧤', s.keeperWon, 'Duels gagnés', 'win'], ['↘', s.keeperLost, 'Duels perdus', 'loss']]
    : [['⚽', s.goals, s.goals === 1 ? 'But' : 'Buts', 'win'], ['✦', s.assists, s.assists === 1 ? 'Passe' : 'Passes', 'assist']];
  return performanceBadges([...matchRecordBadges(s), ...metrics]);
}
function bestTeamPage(){
  const result=bestTeamData(),byId=new Map(result.candidates.map(item=>[item.player.id,item]));
  const ordered=[...result.starters].sort((a,b)=>positions.indexOf(a.selectedRole)-positions.indexOf(b.selectedRole)||b.points-a.points);
  const slots=result.slots.map(slot=>{const pick=byId.get(result.assignments[slot.id]);return `<div class="tactical-slot ${tacticalRole({position:slot.role})} ${pick?'occupied '+bestTeamFit(pick,slot.role):''}" style="left:${slot.x}%;top:${slot.y}%" title="${esc(slot.role)}">${pick?`<div class="tactical-pitch-player">${photo(pick.player.photo,label(pick.player),'tactical-pitch-photo')}<strong>${esc(label(pick.player))}</strong></div>`:`<span>＋</span><small>${esc(slot.role)}</small>`}</div>`}).join('');
  const players=ordered.map(item=>`<div class="best-team-player">${photo(item.player.photo,label(item.player),'best-team-photo')}<div><b>${esc(label(item.player))}</b><small><span class="best-team-role ${tacticalRole({position:item.selectedRole})}">⚑ ${esc(item.selectedRole)}</span>${item.fit==='out'?' · Hors poste':''}</small>${bestTeamPerformance(item)}</div><strong title="Points indicatifs">${Number(item.points.toFixed(2))} <small>pts</small></strong></div>`).join('');
  return `${header('Équipe <span>type.</span>','Une proposition calculée avec les résultats et les statistiques de la saison active.','<button class="btn-secondary" data-best-team-studio>🎨 OUVRIR DANS LE STUDIO</button>')}<section class="panel best-team-controls"><label>Formation<select name="best-team-formation">${Object.keys(tacticalSystems).map(system=>`<option value="${esc(system)}" ${system===result.formation?'selected':''}>${esc(system)}</option>`).join('')}</select></label><div class="best-team-count"><span>PROPOSITION</span><strong>${ordered.length} / 11</strong><small>joueurs retenus</small></div><p>La proposition privilégie les postes adaptés et les performances connues. Elle complète les places avec les joueurs disponibles.</p></section><div class="best-team-layout"><section class="panel best-team-pitch-panel"><div class="panel-heading"><div><span class="panel-label">DISPOSITIF</span><h2>Terrain · ${esc(result.formation)}</h2></div></div><div class="tactical-pitch">${pitchArtwork()}${slots}</div></section><div class="best-team-side"><section class="panel best-team-list"><div class="panel-heading"><div><span class="panel-label">JOUEURS RETENUS</span><h2>Équipe proposée</h2></div><span class="list-count">${ordered.length} / 11</span></div>${players||'<p class="empty-inline">Aucun joueur disponible dans l’effectif de cette saison.</p>'}</section><section class="panel best-team-method"><h3>Comment la proposition est calculée</h3><p><b>Joueurs :</b> 2 points par but, 1 par passe, 1 par victoire, 0,5 par nul, −0,5 par défaite et 0,25 par match joué.</p><p><b>Gardiens :</b> 2 points par clean sheet, 1 par duel gagné, −1 par duel perdu, plus le même bilan de matchs.</p><p>Les valeurs manuelles des fiches remplacent les calculs des rencontres. Ces points sont un indicateur simple pour aider le coach ; les cartons et les actions défensives non saisies ne sont pas utilisés. Les postes de la fiche et les placements des matchs joués sont pris en compte.</p></section></div></div>`;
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
