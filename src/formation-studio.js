/* Éditeur de composition et modèles du Studio. */
const tacticalSystems = {
  '4-3-3': [['AG','BU','AD'], ['MC','MDC','MC'], ['DG','DC','DC','DD'], ['G']],
  '4-3-1-2': [['BU','BU'], ['MOC'], ['MC','MDC','MC'], ['DG','DC','DC','DD'], ['G']],
  '4-4-2': [['BU','BU'], ['MG','MC','MC','MD'], ['DG','DC','DC','DD'], ['G']],
  '4-5-1': [['BU'], ['MG','MC','MOC','MC','MD'], ['DG','DC','DC','DD'], ['G']],
  '3-4-3': [['AG','BU','AD'], ['MG','MC','MC','MD'], ['DC','DC','DC'], ['G']],
  '4-2-3-1': [['BU'], ['MG','MOC','MD'], ['MDC','MDC'], ['DG','DC','DC','DD'], ['G']],
  '4-2-2-2': [['BU','BU'], ['MOC','MOC'], ['MDC','MDC'], ['DG','DC','DC','DD'], ['G']],
  '3-5-2': [['BU','BU'], ['MG','MC','MOC','MC','MD'], ['DC','DC','DC'], ['G']],
  '3-1-4-2': [['BU','BU'], ['MG','MC','MC','MD'], ['MDC'], ['DC','DC','DC'], ['G']],
  '3-1-5-1': [['BU'], ['MG','MC','MOC','MC','MD'], ['MDC'], ['DC','DC','DC'], ['G']],
  '5-3-2': [['BU','BU'], ['MC','MDC','MC'], ['DG','DC','DC','DC','DD'], ['G']],
  '5-4-1': [['BU'], ['MG','MC','MC','MD'], ['DG','DC','DC','DC','DD'], ['G']],
  '2-4-4': [['AG','BU','BU','AD'], ['MG','MC','MC','MD'], ['DC','DC'], ['G']],
  '2-5-3': [['AG','BU','AD'], ['MG','MC','MOC','MC','MD'], ['DC','DC'], ['G']]
};
let tacticalTeamId = '';
let studioCompositionId = '';
let studioImageUrl = '';
let studioGeneration = 0;

// Coordonnées sur le terrain, de l'attaque vers le gardien, suivant les schémas fournis.
const tacticalPositions = {
  '4-4-2':   [{y:17,x:[40,60]}, {y:41,x:[18,39,61,82]}, {y:68,x:[18,39,61,82]}, {y:89,x:[50]}],
  '4-3-3':   [{y:17,x:[22,50,78]}, {y:41,x:[22,50,78]}, {y:68,x:[18,39,61,82]}, {y:89,x:[50]}],
  '4-3-1-2': [{y:17,x:[40,60]}, {y:34,x:[50]}, {y:50,x:[22,50,78]}, {y:68,x:[18,39,61,82]}, {y:89,x:[50]}],
  '4-5-1':   [{y:17,x:[50]}, {y:41,x:[16,33,50,67,84]}, {y:68,x:[18,39,61,82]}, {y:89,x:[50]}],
  '3-4-3':   [{y:17,x:[22,50,78]}, {y:41,x:[18,39,61,82]}, {y:68,x:[22,50,78]}, {y:89,x:[50]}],
  '3-5-2':   [{y:17,x:[40,60]}, {y:41,x:[16,33,50,67,84]}, {y:68,x:[22,50,78]}, {y:89,x:[50]}],
  '3-1-4-2': [{y:17,x:[40,60]}, {y:35,x:[18,39,61,82]}, {y:51,x:[50]}, {y:68,x:[22,50,78]}, {y:89,x:[50]}],
  '3-1-5-1': [{y:17,x:[50]}, {y:38,x:[16,33,50,67,84]}, {y:54,x:[50]}, {y:68,x:[22,50,78]}, {y:89,x:[50]}],
  '5-3-2':   [{y:17,x:[40,60]}, {y:41,x:[22,50,78]}, {y:68,x:[16,33,50,67,84]}, {y:89,x:[50]}],
  '5-4-1':   [{y:17,x:[50]}, {y:41,x:[18,39,61,82]}, {y:68,x:[16,33,50,67,84]}, {y:89,x:[50]}],
  '4-2-2-2': [{y:17,x:[40,60]}, {y:36,x:[25,75]}, {y:51,x:[40,60]}, {y:68,x:[18,39,61,82]}, {y:89,x:[50]}],
  '4-2-3-1': [{y:17,x:[50]}, {y:35,x:[22,50,78]}, {y:51,x:[40,60]}, {y:68,x:[18,39,61,82]}, {y:89,x:[50]}],
  '2-4-4':   [{y:17,x:[18,39,61,82]}, {y:41,x:[18,39,61,82]}, {y:68,x:[40,60]}, {y:89,x:[50]}],
  '2-5-3':   [{y:17,x:[22,50,78]}, {y:41,x:[16,33,50,67,84]}, {y:68,x:[40,60]}, {y:89,x:[50]}]
};
function tacticalSlots(formation) {
  const system = tacticalSystems[formation] ? formation : '4-3-3';
  return tacticalSystems[system].flatMap((roles, row) =>
    tacticalPositions[system][row].x.map((x, index) => ({
      id:`${row}-${index}`, role:roles[index], x, y:tacticalPositions[system][row].y
    }))
  );
}
function tacticalRole(player) {
  const category=playerCategory(player);
  return category==='Gardien'?'gk':category==='Défenseur'?'def':category==='Milieu'?'mid':category==='Attaquant'?'att':'other';
}
function tacticalPlayerIsInjured(player) {
  return playerAvailability(player).status === 'injured' || Number(stats().get(player?.id)?.injuries) > 0;
}
function tacticalNormalize(source) {
  const formation = tacticalSystems[source?.formation] ? source.formation : '4-3-3';
  const slots = tacticalSlots(formation), validIds = new Set(roster().map(p=>p.id));
  // Une composition est un historique de sélection : l'état actuel ne réécrit pas le passé.
  const participants = [...new Set((source?.participantIds || []).filter(id=>validIds.has(id)))];
  const assignments = {}, used = new Set();
  const savedAssignments = source?.assignments || {};
  for (const slot of slots) {
    const id = savedAssignments[slot.id];
    if (validIds.has(id) && participants.includes(id) && !used.has(id)) { assignments[slot.id] = id; used.add(id); }
  }
  const bench = (source?.benchIds || []).filter(id=>participants.includes(id) && !used.has(id));
  const benchSet = new Set(bench);
  for (const id of participants) {
    if (used.has(id) || benchSet.has(id)) continue;
    const player = state.players.find(p=>p.id===id), position=source?.positions?.[id];
    const free = slots.filter(slot=>!assignments[slot.id]).sort((a,b)=>['natural','secondary','compatible','out'].indexOf(playerCanPlay(player,a.role))-['natural','secondary','compatible','out'].indexOf(playerCanPlay(player,b.role)));
    if (position) free.sort((a,b)=>Math.hypot(a.x-position.x,a.y-position.y)-Math.hypot(b.x-position.x,b.y-position.y));
    const slot = free[0];
    if (slot) { assignments[slot.id]=id; used.add(id); }
    else { bench.push(id); benchSet.add(id); }
  }
  const starterIds=new Set(Object.values(assignments));
  return { matchId:source?.matchId || '', formation, assignments, benchIds:bench, participantIds:participants,
    coachName:source?.coachName||'', coachPlayerId:validIds.has(source?.coachPlayerId)?source.coachPlayerId:'',
    captainId:starterIds.has(source?.captainId)?source.captainId:'' };
}
function tacticalSync() {
  composition.participantIds = [...new Set([...Object.values(composition.assignments || {}), ...(composition.benchIds || [])])];
  composition.positions = Object.fromEntries(tacticalSlots(composition.formation).filter(slot=>composition.assignments[slot.id]).map(slot=>[composition.assignments[slot.id],{x:slot.x,y:slot.y}]));
  if(!Object.values(composition.assignments||{}).includes(composition.captainId))composition.captainId='';
}
function tacticalEnsure() {
  const teamSeason = `${activeTeam()?.id || ''}:${activeSeasonId()}`;
  if (tacticalTeamId !== teamSeason) {
    tacticalTeamId = teamSeason;
    composition = tacticalNormalize({formation:'4-3-3'});
  } else if (!composition.assignments || !Array.isArray(composition.benchIds)) composition=tacticalNormalize(composition);
}
function tacticalMove(id, destination) {
  const player=roster().find(p=>p.id===id);
  if (!player) return;
  if (destination !== 'remove' && tacticalPlayerIsInjured(player)) { message('Ce joueur est blessé et ne peut pas être sélectionné dans la formation.'); return; }
  const sourceSlot=Object.keys(composition.assignments).find(key=>composition.assignments[key]===id);
  if (destination === 'remove') {
    if (sourceSlot) delete composition.assignments[sourceSlot];
    composition.benchIds=composition.benchIds.filter(playerId=>playerId!==id);
  } else if (destination === 'bench') {
    if (sourceSlot) delete composition.assignments[sourceSlot];
    if (!composition.benchIds.includes(id)) composition.benchIds.push(id);
  } else {
    const slot=tacticalSlots(composition.formation).find(item=>item.id===destination);
    if (!slot) return;
    const displaced=composition.assignments[destination];
    if (sourceSlot) delete composition.assignments[sourceSlot];
    composition.benchIds=composition.benchIds.filter(playerId=>playerId!==id);
    composition.assignments[destination]=id;
    if (displaced && displaced!==id) {
      if (sourceSlot) composition.assignments[sourceSlot]=displaced;
      else if (!composition.benchIds.includes(displaced)) composition.benchIds.push(displaced);
    }
  }
  tacticalSync();
}
function pitchArtwork() {
  return `<svg class="tactical-lines" viewBox="0 0 680 1000" preserveAspectRatio="none" aria-hidden="true"><rect x="16" y="16" width="648" height="968"/><path d="M16 500H664 M92 16V180H588V16 M92 984V820H588V984 M235 16V78H445V16 M235 984V922H445V984"/><circle cx="340" cy="500" r="104"/><path d="M250 180Q340 260 430 180 M250 820Q340 740 430 820"/><circle cx="340" cy="500" r="4"/><circle cx="340" cy="125" r="4"/><circle cx="340" cy="875" r="4"/></svg>`;
}
function tacticalPlayerCard(player, place='available') {
  const role=tacticalRole(player), status=place==='starter'?'Titulaire':place==='bench'?'Remplaçant':'Disponible', availability=playerAvailability(player), injured=tacticalPlayerIsInjured(player), stateStatus=injured?'injured':availability.status, info=positionInfo(primaryPosition(player));
  return `<article class="tactical-player ${role} ${place} ${injured?'injured':''} ${composition.captainId===player.id?'captain':''}" draggable="${!injured}" data-tactical-player="${esc(player.id)}" title="${injured?'Blessé : joueur indisponible pour la formation':`Glisser ${esc(label(player))}`}" aria-disabled="${injured}"><div class="tactical-player-visual">${photo(player.photo,label(player),'tactical-player-photo')}${injured?'<span class="tactical-injury-badge" aria-label="Blessé">⚕</span>':''}</div>${composition.captainId===player.id?'<span class="tactical-captain-badge">C</span>':''}<div><strong>${esc(label(player))}</strong><small class="tactical-player-position"><i aria-hidden="true">${info?.icon||'◉'}</i> ${esc(primaryPosition(player)||'Poste à définir')}${secondaryPositions(player).length?` · ${esc(secondaryPositions(player).join('/'))}`:''} · ${status}</small>${injured||availability.status!=='available'?`<em class="player-state ${stateStatus}" title="${esc(injured?'Blessé':playerAvailabilityLabel(player))}">${injured?'⚕ BLESSÉ · INDISPONIBLE':availability.status==='suspended'?'⛔ Suspendu':'! Indisponible'}</em>`:''}</div><div class="tactical-card-actions">${place==='available'&&!injured?`<button type="button" data-tactical-add="${esc(player.id)}" title="Ajouter au banc">＋</button>`:place!=='available'?`<button type="button" data-tactical-remove="${esc(player.id)}" title="Retirer de la sélection">×</button>`:''}</div></article>`;
}
function tacticalMiniPitch(system) {
  return `<svg class="tactical-mini-pitch" viewBox="0 0 100 146" aria-hidden="true"><rect x="2" y="2" width="96" height="142" rx="4"/><path d="M2 73H98 M23 2V25H77V2 M23 144V121H77V144 M38 2V12H62V2 M38 144V134H62V144"/><circle cx="50" cy="73" r="15"/>${tacticalSlots(system).map(slot=>`<circle class="mini-player" cx="${slot.x}" cy="${slot.y*1.46}" r="3.5"/>`).join('')}</svg>`;
}
function tacticalMatchPicker() {
  const selected=fixtures().find(match=>match.id===composition.matchId);
  const home=club(selected?.homeClubId),away=club(selected?.awayClubId);
  const scoreKnown=Number.isInteger(selected?.homeScore)&&Number.isInteger(selected?.awayScore),played=selected?.status==='played';
  const center=played?`<span class="tactical-match-score ${scoreKnown?'known':'missing'}"><b>${scoreKnown?`${selected.homeScore} – ${selected.awayScore}`:'— – —'}</b><small>${scoreKnown?'TERMINÉ':'SCORE À RENSEIGNER'}</small></span>`:'<span class="tactical-match-versus">VS</span>';
  return `<div class="tactical-match-picker"><div class="tactical-control-title"><span class="tactical-control-icon">⚽</span><div><span class="panel-label">FEUILLE DE MATCH</span><h2>Rencontre</h2></div></div>${selected?`<div class="tactical-match-summary ${played?'played':'upcoming'}"><div>${logo(home,'tactical-match-logo')}<strong>${esc(home?.name||'Club domicile')}</strong></div>${center}<div>${logo(away,'tactical-match-logo')}<strong>${esc(away?.name||'Club visiteur')}</strong></div><small>${played?'🏁':'📅'} ${played?'Match joué':'Coup d’envoi'} · ${esc(date(selected.date))}${selected.time?` · ${esc(selected.time)}`:''}${selected.competition?` · ${esc(selected.competition)}`:''}</small></div>`:'<p class="tactical-match-empty">Choisis une rencontre dans la barre du haut pour préparer sa composition.</p>'}</div>`;
}
function tacticalFormationPicker() {
  return `<div class="tactical-formation-picker"><div class="tactical-control-title"><span class="tactical-control-icon formation-icon">▦</span><div><span class="panel-label">SCHÉMA TACTIQUE</span><h2>Formation</h2></div></div><div class="tactical-formation-choice"><div><label for="tactical-system-select">Choisir une formation</label><select id="tactical-system-select" name="tactical-system">${Object.keys(tacticalSystems).map(system=>`<option value="${esc(system)}" ${system===composition.formation?'selected':''}>${esc(system)}</option>`).join('')}</select><p class="tactical-formation-count">${Object.keys(composition.assignments).length} / 11 titulaires</p></div><figure class="tactical-formation-preview" aria-label="Aperçu de la formation ${esc(composition.formation)}">${tacticalMiniPitch(composition.formation)}<figcaption>Aperçu <b>${esc(composition.formation)}</b></figcaption></figure></div></div>`;
}
function tacticalCoachName(item) {
  const player = state.players.find(record => record.id === item.coachPlayerId);
  return player ? label(player) : (item.coachName || '').trim();
}

function tacticalStaffPicker(){
  const starters=Object.values(composition.assignments||{}).map(id=>state.players.find(player=>player.id===id)).filter(Boolean).sort((a,b)=>label(a).localeCompare(label(b),'fr'));
  const captain=starters.find(player=>player.id===composition.captainId);
  const coaches = roster().slice().sort((a,b)=>label(a).localeCompare(label(b),'fr'));
  return `<div class="tactical-staff-bar"><div class="tactical-staff-heading"><span>★</span><div><span>ENCADREMENT & LEADERSHIP</span><h2>Coach et capitaine</h2></div></div>
    <div class="tactical-coach-fields"><label><span>Coach</span><select name="tactical-coach-player"><option value="">Saisir un nom</option>${coaches.map(player=>`<option value="${esc(player.id)}" ${composition.coachPlayerId===player.id?'selected':''}>${esc(label(player))} · ${esc(primaryPosition(player)||'—')}</option>`).join('')}</select></label>
    ${composition.coachPlayerId ? '' : `<label><span>Nom du coach</span><input name="tactical-coach" value="${esc(composition.coachName||'')}" placeholder="Saisir un nom"></label>`}</div>
    <label><span>Capitaine</span><select name="tactical-captain"><option value="">Choisir parmi les titulaires</option>${starters.map(player=>`<option value="${esc(player.id)}" ${composition.captainId===player.id?'selected':''}>${esc(label(player))} · ${esc(primaryPosition(player)||'Poste à définir')}</option>`).join('')}</select></label>
    <div class="tactical-staff-statuses"><div><span>${composition.coachPlayerId ? 'Joueur-coach retenu' : 'Coach retenu'}</span><b class="tactical-staff-coach">${esc(tacticalCoachName(composition)||'À définir')}</b></div><div><span>Capitaine retenu</span><b class="tactical-staff-captain"><i aria-hidden="true">C</i>${esc(captain?label(captain):'À choisir')}</b></div></div><button type="button" class="btn-primary tactical-staff-save" data-tactical-save>💾 ENREGISTRER LA COMPOSITION</button></div>`;
}
function tacticalRosterCards(players, placeForPlayer=()=> 'available') {
  return `<div class="tactical-roster-cards tactical-unified-roster">${players.map(player=>tacticalPlayerCard(player,placeForPlayer(player))).join('')}</div>`;
}
function formationEditor() {
  tacticalEnsure();
  const slots=tacticalSlots(composition.formation), selected=new Set(composition.participantIds);
  const players=roster().slice().sort((a,b)=>positions.indexOf(primaryPosition(a))-positions.indexOf(primaryPosition(b))||label(a).localeCompare(label(b),'fr'));
  const playerCards=tacticalRosterCards(players,p=>composition.benchIds.includes(p.id)?'bench':selected.has(p.id)?'starter':'available');
  const bench=composition.benchIds.map(id=>state.players.find(p=>p.id===id)).filter(Boolean);
  return `${header('Formation <span>& composition.</span>','La rencontre choisie en haut de l’application est utilisée pour cette composition.', '<button class="btn-primary" data-tactical-save>💾 ENREGISTRER</button>')}<section class="panel tactical-controls">${tacticalMatchPicker()}${tacticalFormationPicker()}${tacticalStaffPicker()}</section><div class="tactical-workspace"><div class="tactical-left"><section class="panel tactical-field-panel"><div class="tactical-panel-heading"><div><span class="panel-label">COMPOSITION</span><h2>Terrain · ${esc(composition.formation)}</h2></div><span><i class="fit-dot natural"></i> naturel · <i class="fit-dot secondary"></i> secondaire · <i class="fit-dot compatible"></i> compatible · <i class="fit-dot out"></i> hors poste</span></div><div class="tactical-pitch">${pitchArtwork()}${slots.map(slot=>{const player=state.players.find(p=>p.id===composition.assignments[slot.id]),fit=player?playerCanPlay(player,slot.role):'';return `<div class="tactical-slot ${tacticalRole({position:slot.role})} ${player?'occupied':''} ${fit} ${composition.captainId===player?.id?'captain':''}" data-tactical-slot="${slot.id}" style="left:${slot.x}%;top:${slot.y}%" title="${esc(positionName(slot.role))}${player?` · ${fit==='natural'?'Poste naturel':fit==='secondary'?'Poste secondaire':fit==='compatible'?'Même ligne':'Hors poste'}`:''}">${player?`<div draggable="true" data-tactical-player="${esc(player.id)}" class="tactical-pitch-player">${photo(player.photo,label(player),'tactical-pitch-photo')}${composition.captainId===player.id?'<span class="tactical-captain-badge">C</span>':''}<strong>${esc(label(player))}</strong><small>${esc(slot.role)}</small></div>`:`<span>＋</span><small>${esc(slot.role)}</small>`}</div>`}).join('')}</div></section><section class="panel tactical-bench" data-tactical-bench><div class="tactical-panel-heading"><div><span class="panel-label">GROUPE DE MATCH</span><h2>🪑 Banc de touche</h2></div><span>${bench.length} remplaçant${bench.length===1?'':'s'}</span></div><div class="tactical-bench-cards">${bench.length?bench.map(p=>tacticalPlayerCard(p,'bench')).join(''):'<p>Glisse ici les joueurs remplaçants, ou utilise le bouton ＋ de leur fiche.</p>'}</div></section></div><aside class="panel tactical-roster"><div class="tactical-panel-heading"><div><span class="panel-label">ÉQUIPE ACTIVE</span><h2>Effectif par poste</h2></div><span>${roster().length} joueurs</span></div><p class="tactical-help">Glisse une fiche vers le terrain ou le banc. Les icônes indiquent le poste de chaque joueur.</p>${playerCards||'<p>Aucun joueur dans cette équipe.</p>'}</aside></div>`;
}

const svgEscape = value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
async function studioAsset(path) {
  if (!path) return '';
  if (/^data:image\//.test(path)) return path;
  try { return await window.stadium.readImage(path); } catch { return ''; }
}
async function studioCreateSvg(layout, selectedFormation) {
  const width=1600, ink='#25354d', muted='#748197', navy='#17263d', accent='#9c2346';
  const text=(x,y,value,size=20,color=ink,weight=500,anchor='start')=>`<text x="${x}" y="${y}" font-family="Segoe UI,Arial,sans-serif" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}">${svgEscape(value)}</text>`;
  const fit=(value,max=25)=>String(value||'').length>max?String(value).slice(0,max-1)+'…':String(value||'');
  const imagePaths=new Set([...state.clubs.map(c=>c.logo),...roster().map(p=>p.photo)].filter(Boolean));
  const assets=new Map(await Promise.all([...imagePaths].map(async path=>[path,await studioAsset(path)])));
  const picture=(path,x,y,w,h,initials,align='xMidYMid')=>assets.get(path)?`<image href="${svgEscape(assets.get(path))}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="${align} slice"/>`:`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#e9eef8"/>${text(x+w/2,y+h/2+5,initials||'FC',16,'#536989',700,'middle')}`;
  if (layout === 'club' || layout === 'players') return studioStatsPoster(layout, { text, fit, picture });
  const active=club(ownClub()),title={club:'STATISTIQUES DU CLUB',results:'RÉSULTATS DES RENCONTRES',players:'STATISTIQUES DES JOUEURS',coach:'CLASSEMENTS DU COACH',standings:'CLASSEMENT DU CHAMPIONNAT',formation:'COMPOSITION D’ÉQUIPE',bestteam:'ÉQUIPE TYPE'}[layout]||'SR1 FOOT';
  const banner=`<rect width="1600" height="120" fill="${navy}"/><rect width="1600" height="7" fill="${accent}"/>${picture(active?.logo,42,24,66,66,'FC')}${text(126,55,fit(active?.name||activeTeam()?.name||'Équipe',42),27,'#fff',700)}${text(126,86,title,16,'#c7d4e4',600)}${text(1550,54,fit(activeTeam()?.name||'',35),19,'#fff',600,'end')}${text(1550,82,fit(activeSeasonName(),35),14,'#c7d4e4',500,'end')}`;
  let body='',height=1100;
  if (layout==='coach') {
    const rankings=studioCoachRankings(),cols=3,cardWidth=480,gap=24,rowHeight=58;
    const columnHeights=Array(cols).fill(160);
    rankings.forEach(card=>{
        const column=columnHeights.indexOf(Math.min(...columnHeights));
        const top=columnHeights[column],cardHeight=82+Math.max(1,card.entries.length)*rowHeight;
        const x=55+column*(cardWidth+gap);
        body+=`<rect x="${x}" y="${top}" width="${cardWidth}" height="${cardHeight}" rx="12" fill="#fff" stroke="#e1e8f1"/><rect x="${x}" y="${top}" width="${cardWidth}" height="5" rx="2" fill="${card.color}"/><circle cx="${x+27}" cy="${top+33}" r="10" fill="${card.color}" opacity=".15"/><circle cx="${x+27}" cy="${top+33}" r="4" fill="${card.color}"/>${text(x+47,top+31,card.title,17,ink,700)}${text(x+47,top+53,fit(card.description,48),12,muted,500)}<line x1="${x+15}" y1="${top+69}" x2="${x+cardWidth-15}" y2="${top+69}" stroke="#eaf0f6"/>`;
        if(!card.entries.length)body+=text(x+18,top+103,'Pas encore de données pour ce classement.',13,muted);
        card.entries.forEach((entry,index)=>{
          const y=top+76+index*rowHeight,p=entry.player,name=entry.name||label(p),initial=(label(p)||'?').slice(0,2).toUpperCase();
          const value=String(entry.value),valueWidth=Math.max(50,Math.min(118,value.length*8+20));
          body+=`${index?`<line x1="${x+15}" y1="${y-4}" x2="${x+cardWidth-15}" y2="${y-4}" stroke="#edf1f6"/>`:''}${picture(p.photo,x+16,y,33,45,initial,'xMidYMin')}`;
          const nameX = x + 60, maxName = 27;
          const detailParts=entry.detail.split(' · '),detailLines=[''];
          for(const part of detailParts){const last=detailLines.length-1,joined=detailLines[last]?`${detailLines[last]} · ${part}`:part;if(joined.length>37&&detailLines[last])detailLines.push(part);else detailLines[last]=joined;}
          body+=`${text(nameX,y+14,fit(name,maxName),14,ink,700)}${detailLines.slice(0,2).map((line,i)=>text(nameX,y+30+i*13,fit(line,37),10,muted,500)).join('')}<rect x="${x+cardWidth-valueWidth-15}" y="${y+8}" width="${valueWidth}" height="29" rx="7" fill="#edf2ff"/>${text(x+cardWidth-valueWidth/2-15,y+28,value,13,'#4564c8',700,'middle')}`;
        });
        columnHeights[column]=top+cardHeight+gap;
    });
    height=Math.max(...columnHeights)+55;
    body+=text(60,height-22,'Statistiques de la saison active',12,muted);
  } else if (layout==='standings') {
    const record=standingRecord(false),rows=standingRows(record||{rows:[]}),rowHeight=58,top=270;
    height=Math.max(780,top+Math.max(1,rows.length)*rowHeight+100);
    body+=`<rect x="55" y="150" width="1490" height="${height-205}" rx="22" fill="#fff" stroke="#dfe7f1"/><circle cx="1450" cy="180" r="190" fill="#e3ebff" opacity=".7"/>${text(85,197,fit(record?.name||'Classement',45),25,ink,800)}${text(85,228,`${activeTeam()?.name||'Équipe'} · ${activeSeasonName()}`,15,muted,600)}${text(1510,200,`${rows.length} club${rows.length===1?'':'s'}`,15,'#5268c8',750,'end')}`;
    const columns=[['MJ',675],['G',760],['N',835],['P',910],['BP',995],['BC',1070],['DB',1150],['PTS',1235],['5 DERNIERS',1400]];
    body+=`<rect x="75" y="242" width="1450" height="38" rx="8" fill="#f2f5fa"/>${text(92,267,'#',11,muted,800)}${text(145,267,'CLUB',11,muted,800)}${columns.map(([labelText,x])=>text(x,267,labelText,11,muted,800,'middle')).join('')}`;
    if(!rows.length)body+=`${text(100,340,'Aucun classement renseigné pour cette équipe et cette saison.',19,muted,650)}${text(100,370,'Ajoute les clubs participants depuis le module Classement.',14,muted,500)}`;
    rows.forEach((row,index)=>{const item=club(row.clubId),y=top+index*rowHeight,own=row.clubId===ownClub(),source=record.rows.find(entry=>entry.clubId===row.clubId),form=Array.isArray(source?.form)?source.form.slice(-5):[];while(form.length<5)form.unshift('');body+=`<rect x="75" y="${y}" width="1450" height="${rowHeight-3}" rx="8" fill="${own?'#edf3ff':index%2?'#fff':'#f8fafd'}"/>${own?`<rect x="75" y="${y}" width="6" height="${rowHeight-3}" rx="3" fill="#536fe2"/>`:''}${text(105,y+35,index+1,14,own?'#405dcc':ink,800,'middle')}${picture(item?.logo,135,y+9,38,38,item?.shortName||'FC')}${text(188,y+33,fit(item?.name||'Club',30),15,ink,own?800:650)}${text(675,y+34,row.played,14,ink,650,'middle')}${text(760,y+34,row.wins,14,ink,650,'middle')}${text(835,y+34,row.draws,14,ink,650,'middle')}${text(910,y+34,row.losses,14,ink,650,'middle')}${text(995,y+34,row.goalsFor,14,ink,650,'middle')}${text(1070,y+34,row.goalsAgainst,14,ink,650,'middle')}${text(1150,y+34,`${row.difference>0?'+':''}${row.difference}`,14,row.difference>0?'#168457':row.difference<0?'#c4485c':ink,750,'middle')}${text(1235,y+34,row.points,16,'#172d4a',900,'middle')}`;form.forEach((result,formIndex)=>{const cx=1320+formIndex*40,color=result==='W'?'#27a762':result==='D'?'#9da6b4':result==='L'?'#e34d57':'#dfe4ea',mark=result==='W'?'✓':result==='D'?'−':result==='L'?'×':'·';body+=`<circle cx="${cx}" cy="${y+28}" r="13" fill="${color}"/>${text(cx,y+33,mark,12,result?'#fff':'#9da6b4',850,'middle')}`})});
    body+=text(85,height-35,'Présentation saisie manuellement · Aucun croisement automatique avec les rencontres ou les statistiques.',12,muted,500);
  } else if (layout==='formation' || layout==='bestteam') {
    const best=layout==='bestteam'?bestTeamData():null;
    const item=best?{formation:best.formation,assignments:best.assignments,benchIds:[],matchId:''}:selectedFormation ? tacticalNormalize(selectedFormation) : tacticalNormalize({formation:'4-3-3'});
    const slots=tacticalSlots(item.formation),match=state.matches.find(m=>m.id===item.matchId);
    const bench=best?[...best.starters].sort((a,b)=>positions.indexOf(a.selectedRole)-positions.indexOf(b.selectedRole)||b.points-a.points).map(entry=>entry.player):item.benchIds.map(id=>state.players.find(p=>p.id===id)).filter(Boolean);
    const starters=slots.filter(slot=>state.players.some(p=>p.id===item.assignments[slot.id]));
    const captain=state.players.find(player=>player.id===item.captainId),coachName=tacticalCoachName(item);
    const home=club(match?.homeClubId),away=club(match?.awayClubId);
    const field={x:55,y:175,w:868,h:990},scoreKnown=Number.isInteger(match?.homeScore)&&Number.isInteger(match?.awayScore),played=match?.status==='played';
    height=Math.max(1240,780+Math.max(bench.length,1)*68);
    body+=`<circle cx="1515" cy="170" r="260" fill="#dfe8ff" opacity=".72"/><circle cx="70" cy="${height-80}" r="250" fill="#f7dce5" opacity=".6"/><path d="M0 365 Q350 185 770 330 T1600 260 V0 H0Z" fill="#e8eefb" opacity=".7"/><g filter="url(#softShadow)"><rect x="${field.x}" y="${field.y}" width="${field.w}" height="${field.h}" rx="30" fill="url(#pitchGradient)"/></g>`;
    for(let i=0;i<10;i++)if(i%2===0)body+=`<rect x="${field.x}" y="${field.y+i*field.h/10}" width="${field.w}" height="${field.h/10}" fill="#0a4f36" opacity=".17"/>`;
    body+=`<rect x="${field.x+12}" y="${field.y+12}" width="${field.w-24}" height="${field.h-24}" rx="22" fill="none" stroke="#ffffff55" stroke-width="3"/><g transform="translate(${field.x} ${field.y}) scale(${field.w/680} ${field.h/1000})" fill="none" stroke="#fff" stroke-width="3"><rect x="16" y="16" width="648" height="968" rx="8"/><path d="M16 500H664 M92 16V180H588V16 M92 984V820H588V984 M235 16V78H445V16 M235 984V922H445V984"/><circle cx="340" cy="500" r="104"/><path d="M250 180Q340 260 430 180 M250 820Q340 740 430 820"/><circle cx="340" cy="500" r="5" fill="#fff"/></g>`;
    for (const slot of slots) {
      const player=state.players.find(p=>p.id===item.assignments[slot.id]);if(!player)continue;
      const x=field.x+field.w*slot.x/100,y=field.y+field.h*slot.y/100;
      const cardColor={Gardien:'#20a873','Défenseur':'#4388e6','Milieu':'#8964da','Attaquant':'#e45d70'}[playerCategory(player)]||'#8392a8';
      body+=`<g transform="translate(${x} ${y}) scale(1.13) translate(${-x-36} ${-y-61})" filter="url(#cardShadow)"><rect x="${x-6}" y="${y-6}" width="84" height="132" rx="16" fill="#fff"/><rect x="${x-6}" y="${y-6}" width="84" height="8" rx="4" fill="${cardColor}"/>${picture(player.photo,x,y,72,98,(label(player)||'?').slice(0,2).toUpperCase(),'xMidYMin')}<rect x="${x}" y="${y+94}" width="72" height="28" rx="8" fill="#fff"/>${text(x+36,y+113,fit(label(player),10),13,ink,750,'middle')}<circle cx="${x+67}" cy="${y+5}" r="15" fill="${cardColor}"/>${text(x+67,y+9,slot.role,10,'#fff',800,'middle')}${item.captainId===player.id?`<circle cx="${x+5}" cy="${y+5}" r="14" fill="#f0b52f" stroke="#fff" stroke-width="3"/>${text(x+5,y+10,'C',12,'#563900',900,'middle')}`:''}</g>`;
    }
    body+=`<g filter="url(#softShadow)"><rect x="938" y="175" width="607" height="${height-235}" rx="28" fill="#ffffffee"/></g><rect x="938" y="175" width="607" height="112" rx="28" fill="url(#headerGradient)"/><path d="M938 258 Q1160 315 1545 235 V175 H938Z" fill="#ffffff12"/>${text(979,213,best?'★  ÉQUIPE DE LA SAISON':'⚽  FEUILLE DE MATCH',16,'#cbd7e8',750)}${text(979,248,best?'ÉQUIPE TYPE':'COMPOSITION D’ÉQUIPE',27,'#fff',800)}`;
    if(match){
      body+=`${picture(home?.logo,958,306,60,60,'FC')}${text(1030,333,fit(home?.name||'Club',18),15,ink,750)}${text(1030,354,'DOMICILE',10,muted,700)}${picture(away?.logo,1480,306,60,60,'FC')}${text(1468,333,fit(away?.name||'Club',18),15,ink,750,'end')}${text(1468,354,'VISITEUR',10,muted,700,'end')}`;
      body+=`<rect x="1180" y="302" width="120" height="70" rx="22" fill="${played?'#17263d':'#edf2ff'}"/>${text(1240,337,scoreKnown?`${match.homeScore} – ${match.awayScore}`:'— : —',26,played?'#fff':'#405dcc',850,'middle')}${text(1240,358,match.forfeitSide ? matchForfeitLabel(match) : played?(scoreKnown?'TERMINÉ':'À COMPLÉTER'):'À VENIR',11,played?'#aebed3':'#7080b5',800,'middle')}`;
      body+=text(958,402,[date(match.date),match.time,match.competition].filter(Boolean).join(' · '),14,muted,600);
      if(match.venue)body+=text(958,427,'⌖  '+fit(match.venue,48),13,muted,500);
    }else body+=text(958,330,best?'Proposition calculée pour la saison active':'Choisir une composition enregistrée',15,muted);
    const coachDisplay=best?'Analyse automatique SR1 Foot':coachName||'À définir',captainDisplay=best?'Non attribué':captain?label(captain):'À choisir';
    body+=`<rect x="958" y="458" width="552" height="92" rx="18" fill="url(#formationGradient)"/><circle cx="992" cy="504" r="21" fill="#ffffffaa"/>${text(992,511,'⚽',18,'#405ccc',700,'middle')}${text(1025,489,'FORMATION CHOISIE',11,'#6375a3',750)}${text(1025,526,item.formation,29,'#314fbf',850)}${text(1490,491,`${starters.length} / ${slots.length} titulaires`,14,ink,700,'end')}${text(1490,520,best?'Points indicatifs · par poste':`${bench.length} remplaçant${bench.length===1?'':'s'}`,13,muted,600,'end')}<rect x="958" y="568" width="552" height="88" rx="18" fill="#17263d"/>${text(982,594,'ENCADREMENT',10,'#aebdd0',750)}${text(982,626,'COACH',11,'#aebdd0',750)}${text(1040,626,fit(coachDisplay,25),16,'#fff',750)}<circle cx="1320" cy="612" r="22" fill="#f0b52f"/>${text(1320,618,'C',16,'#563900',900,'middle')}${text(1354,600,'CAPITAINE',10,'#aebdd0',750)}${text(1354,627,fit(captainDisplay,17),16,'#fff',750)}${text(958,700,(best?'JOUEURS RETENUS · ':'BANC DE TOUCHE · ')+bench.length,16,accent,750)}`;
    if(!bench.length)body+=text(958,735,best?'Aucune statistique disponible.':'Aucun remplaçant sélectionné.',14,muted);
    bench.forEach((p,i)=>{const x=958,y=720+i*68,pick=best?.starters.find(entry=>entry.player.id===p.id),role=pick?.selectedRole||primaryPosition(p)||'—',roleColor={Gardien:'#20a873','Défenseur':'#4388e6','Milieu':'#8964da','Attaquant':'#e45d70'}[playerCategory(p)]||'#8392a8';body+=`<rect x="958" y="${y-4}" width="552" height="62" rx="14" fill="${i%2?'#fff':'#f6f8fc'}" stroke="#e8edf5"/><rect x="958" y="${y-4}" width="5" height="62" rx="3" fill="${roleColor}"/>${picture(p.photo,x+12,y,42,54,(label(p)||'?').slice(0,2).toUpperCase(),'xMidYMin')}${text(x+66,y+23,fit(label(p),27),15,ink,700)}${text(x+66,y+44,role,11,roleColor,750)}${pick?text(1490,y+29,`${Number(pick.points.toFixed(2))} pts`,14,'#405ccc',700,'end'):''}`;});
  } else {
    const matches = fixtures().filter(match => match.status === 'played');
    const rowHeight = 52, matchHeight = 100 + Math.max(1, matches.length) * rowHeight;
    height = Math.max(700, 205 + matchHeight);
    body += `<rect x="55" y="155" width="1490" height="${matchHeight}" rx="14" fill="#fff" stroke="#e0e7f1"/>${text(80, 196, 'MATCHS JOUÉS', 21, ink, 700)}`;
    if (!matches.length) body += text(80, 245, 'Aucune rencontre jouée.', 15, muted);
    matches.forEach((match, index) => {
      const row = 215 + index * rowHeight, home = club(match.homeClubId), away = club(match.awayClubId);
      const score = [matchForfeitLabel(match), matchHasScore(match) ? `${match.homeScore} – ${match.awayScore}` : ''].filter(Boolean).join(' · ') || '—';
      body += `<rect x="70" y="${row}" width="1460" height="${rowHeight}" fill="${index % 2 ? '#fff' : '#f6f8fc'}"/>${picture(home?.logo, 82, row + 10, 32, 32, 'FC')}${text(128, row + 32, fit(home?.name || 'Club', 35), 16, ink, 700)}${text(800, row + 33, score, 19, accent, 800, 'middle')}${text(1473, row + 32, fit(away?.name || 'Club', 35), 16, ink, 700, 'end')}${picture(away?.logo, 1485, row + 10, 32, 32, 'FC')}`;
    });
  }
  const defs=`<defs><linearGradient id="pitchGradient" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#23915a"/><stop offset=".52" stop-color="#176f47"/><stop offset="1" stop-color="#0f5a3b"/></linearGradient><linearGradient id="headerGradient" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#17263d"/><stop offset=".58" stop-color="#243d61"/><stop offset="1" stop-color="#9c2346"/></linearGradient><linearGradient id="formationGradient" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef2ff"/><stop offset="1" stop-color="#f8eaf0"/></linearGradient><filter id="softShadow" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="14" stdDeviation="18" flood-color="#1b2c46" flood-opacity=".18"/></filter><filter id="cardShadow" x="-35%" y="-25%" width="170%" height="170%"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#102d24" flood-opacity=".38"/></filter></defs>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${defs}<rect width="${width}" height="${height}" fill="#f1f5fa"/>${banner}${body}</svg>`;
}
function studioEditor() {
  studioImageUrl = '';
  const templates=[['club','📊','Statistiques du club','Résultats et effectif'],['standings','🏅','Classement du championnat','Tableau manuel de l’équipe active'],['coach','🏆','Classements du coach','Gardiens, postes et performances'],['bestteam','⭐','Équipe type','Proposition calculée pour la saison'],['results','📅','Résultats des matchs','Scores de la saison'],['players','⚽','Statistiques des joueurs','Matchs, buts, passes et cartons'],['formation','📋','Composition d’équipe','Terrain et banc de touche']];
  const formations=state.formations.filter(item=>item.teamId===activeTeam()?.id && (item.seasonId||'')===activeSeasonId());
  if (!formations.some(item=>item.id===studioCompositionId)) studioCompositionId=formations.find(item=>item.matchId===appCurrentMatch()?.id)?.id||'';
  const selected=templates.find(item=>item[0]===studioLayout)||templates[0];
  studioLayout = selected[0];
  const generation=++studioGeneration;
  Promise.resolve().then(async()=>{
    try {
      const svg=await studioCreateSvg(studioLayout,formations.find(item=>item.id===studioCompositionId));
      if(generation!==studioGeneration||page!=='studio')return;
      studioImageUrl=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      const preview=document.getElementById('studio-generated-preview');if(preview)preview.src=studioImageUrl;
    } catch(error) { console.error(error);message('Impossible de préparer l’aperçu.'); }
  });
  return `${header('Studio <span>graphique.</span>','Crée une affiche à partager ou à imprimer.')}<div class="studio-workspace"><aside class="panel studio-library"><div class="studio-library-head"><span class="panel-label">MODÈLES DISPONIBLES</span><h2>Choisis un modèle</h2></div>${templates.map(([id,icon,title,description])=>`<button type="button" class="studio-template ${studioLayout===id?'selected':''}" data-studio-select="${id}"><span class="studio-template-icon">${icon}</span><span><b>${title}</b><small>${description}</small></span><i>↗</i></button>`).join('')}${studioLayout==='formation'?`<label class="studio-formation-select">Composition enregistrée<select name="studio-composition"><option value="">${formations.length?'Choisir une composition':'Aucune composition enregistrée'}</option>${formations.map(item=>{const match=state.matches.find(m=>m.id===item.matchId),scored=Number.isInteger(match?.homeScore)&&Number.isInteger(match?.awayScore),suffix=match?.status==='played'&&scored?` · ${match.homeScore}–${match.awayScore}`:'';return `<option value="${esc(item.id)}" ${item.id===studioCompositionId?'selected':''}>${esc(item.title||'Composition de match')}${suffix}</option>`}).join('')}</select></label><p class="studio-preview-help">Les compositions liées à un match joué affichent automatiquement son score.</p>`:''}</aside><section class="studio-preview-column"><div class="studio-toolbar"><div><span class="panel-label">APERÇU DE LA CRÉATION</span><b>${esc(selected[2])}</b></div><div class="studio-export-actions"><button class="btn-secondary" type="button" data-studio-print>🖨 IMPRIMER</button><button class="btn-secondary" type="button" data-studio-pdf>📄 CRÉER UN PDF</button><button class="btn-primary" type="button" data-studio-png>🖼 EXPORTER PNG</button></div></div><div class="studio-preview-shell"><div class="studio-artboard ${['club', 'players'].includes(studioLayout) ? 'studio-portrait' : ''}" id="studio-artboard"><img id="studio-generated-preview" alt="Aperçu de ${esc(selected[2])}"></div></div><p class="studio-preview-help">L’aperçu utilise les données de l’équipe active.</p></section></div>`;
}
async function tacticalSave() {
  tacticalSync();
  const match=fixtures().find(item=>item.id===composition.matchId);
  if (!match) { message('Choisis une rencontre de l’équipe active.');return; }
  const old=state.formations.find(item=>item.teamId===activeTeam()?.id && (item.seasonId||'')===activeSeasonId() && item.matchId===match.id);
  const record={...old,id:old?.id||crypto.randomUUID(),teamId:activeTeam()?.id,seasonId:activeSeasonId(),title:`${club(match.homeClubId)?.name||'Club'} – ${club(match.awayClubId)?.name||'Club'}`,formation:composition.formation,matchId:match.id,coachName:tacticalCoachName(composition),coachPlayerId:composition.coachPlayerId||'',captainId:composition.captainId||'',assignments:{...composition.assignments},benchIds:[...composition.benchIds],participantIds:[...composition.participantIds],positions:{...composition.positions},createdAt:old?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
  await save('formations',[...state.formations.filter(item=>item.id!==record.id),record]);
  const participantIds = [...composition.participantIds];
  try { await changeMatches(matches=>matches.map(item=>item.id===match.id?{...item,participantIds}:item)); }
  catch(error) { message('Composition enregistrée. Les participants de la rencontre n’ont pas pu être mis à jour. Réessaie d’enregistrer.');throw error; }
  message('Composition et participants enregistrés.');render();
}
function studioExportFilename(extension) {
  const formation=state.formations.find(item=>item.id===studioCompositionId),match=state.matches.find(item=>item.id===formation?.matchId);
  const home=club(match?.homeClubId)?.shortName||club(match?.homeClubId)?.name,away=club(match?.awayClubId)?.shortName||club(match?.awayClubId)?.name;
  const score=match?.status==='played'&&Number.isInteger(match.homeScore)&&Number.isInteger(match.awayScore)?`${match.homeScore}-${match.awayScore}`:'';
  const detail=match?[home,away,score].filter(Boolean).join('-'):formation?.formation||'';
  return stadiumExportName(studioLayout,extension,detail);
}
async function studioExportPng() {
  if (!studioImageUrl) { message('L’aperçu est en cours de préparation.');return; }
  const image=new Image();
  await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(new Error('Impossible de préparer l’image.'));image.src=studioImageUrl;});
  const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
  const context=canvas.getContext('2d');context.fillStyle='#f1f5fa';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0);
  const result=await window.stadium.exportImage(canvas.toDataURL('image/png'),studioExportFilename('png'));
  if(!result.canceled)message(`Image enregistrée : ${exportedFileLabel(result.filePath)}`);
}
content.addEventListener('change',event=>{
  if(event.target.name==='tactical-match'){
    const matchId=event.target.value, existing=state.formations.find(item=>item.teamId===activeTeam()?.id&&(item.seasonId||'')===activeSeasonId()&&item.matchId===matchId),match=fixtures().find(item=>item.id===matchId);
    appChooseMatch(matchId);render();
  } else if(event.target.name==='tactical-captain') {
    composition.captainId=event.target.value;render();
  } else if(event.target.name==='tactical-coach-player') {
    composition.coachPlayerId=event.target.value;render();
  } else if(event.target.name==='tactical-system') {
    const previous={...composition,formation:event.target.value,assignments:{},benchIds:[...composition.benchIds]};
    composition=tacticalNormalize(previous);render();
  } else if(event.target.name==='studio-composition') { const saved=state.formations.find(item=>item.id===event.target.value);if(saved)appChooseMatch(saved.matchId);studioCompositionId=event.target.value;render(); }
},true);
content.addEventListener('input',event=>{if(event.target.name==='tactical-coach'){composition.coachName=event.target.value;const preview=content.querySelector('.tactical-staff-coach');if(preview)preview.textContent=event.target.value.trim()||'À définir'}},true);
content.addEventListener('click',async event=>{
  const button=event.target.closest('button');if(!button)return;
  try {
    if(button.dataset.tacticalSystem){event.stopImmediatePropagation();const previous={...composition,formation:button.dataset.tacticalSystem,assignments:{},benchIds:[...composition.benchIds]};composition=tacticalNormalize(previous);render();}
    else if(button.dataset.tacticalAdd){event.stopImmediatePropagation();tacticalMove(button.dataset.tacticalAdd,'bench');render();}
    else if(button.dataset.tacticalRemove){event.stopImmediatePropagation();tacticalMove(button.dataset.tacticalRemove,'remove');render();}
    else if(button.hasAttribute('data-tactical-save')){event.stopImmediatePropagation();button.disabled=true;await tacticalSave();}
    else if(button.dataset.studioSelect){event.stopImmediatePropagation();studioLayout=button.dataset.studioSelect;studioImageUrl='';render();}
    else if(button.hasAttribute('data-studio-print')){event.stopImmediatePropagation();if(!studioImageUrl)message('L’aperçu est en cours de préparation.');else window.print();}
    else if(button.hasAttribute('data-studio-pdf')){event.stopImmediatePropagation();if(!studioImageUrl){message('L’aperçu est en cours de préparation.');return;}const result=await window.stadium.exportPdf(studioExportFilename('pdf'));if(!result.canceled)message(`PDF enregistré : ${exportedFileLabel(result.filePath)}`);}
    else if(button.hasAttribute('data-studio-png')){event.stopImmediatePropagation();await studioExportPng();}
  } catch(error){console.error(error);message(error.message||'L’opération a échoué.');button.disabled=false;}
},true);
content.addEventListener('dragstart',event=>{
  const card=event.target.closest('[data-tactical-player]');if(!card)return;
  const player=state.players.find(item=>item.id===card.dataset.tacticalPlayer);
  if (tacticalPlayerIsInjured(player)) { event.preventDefault(); message('Ce joueur est blessé et ne peut pas être sélectionné dans la formation.'); return; }
  event.dataTransfer.setData('text/plain',card.dataset.tacticalPlayer);event.dataTransfer.effectAllowed='move';
},true);
content.addEventListener('dragover',event=>{
  if(event.target.closest('[data-tactical-slot],[data-tactical-bench]')){event.preventDefault();event.dataTransfer.dropEffect='move';}
},true);
content.addEventListener('drop',event=>{
  const target=event.target.closest('[data-tactical-slot],[data-tactical-bench]');if(!target)return;
  event.preventDefault();event.stopImmediatePropagation();
  const playerId=event.dataTransfer.getData('text/plain');
  tacticalMove(playerId,target.dataset.tacticalSlot||'bench');render();
},true);
