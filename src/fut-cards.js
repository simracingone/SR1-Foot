/* Cartes FUT : calcul local à partir des données de l'équipe et de la saison actives. */
let futSelectedPlayerId = '';
const futClamp = (value, min = 20, max = 99) => Math.max(min, Math.min(max, Math.round(Number(value) || 0)));
const futMetricFields = [
  ['shots','Tirs','🎯'],['shotsOnTarget','Cadrés','🥅'],['keyPasses','Passes clés','✦'],['successfulDribbles','Dribbles','〽'],
  ['tackles','Tacles','🛡'],['interceptions','Interceptions','⚡'],['defensiveReturns','Retours déf.','↩'],['clearances','Sauvetages','🚧'],
  ['saves','Arrêts','🧤'],['physicalDuelsWon','Duels gagnés','💪'],['coachAdjustment','Bonus / malus','±']
];
const futLevels = [
  ['pace','VIT · Vitesse',['Lent','Normal','Rapide','Très rapide']],
  ['shooting','TIR · Tir',['Tir faible','Tir correct','Bon tireur','Excellent tireur']],
  ['passing','PAS · Passe',['Passes imprécises','Passes correctes','Bon passeur','Excellent passeur']],
  ['dribbling','DRI · Dribble',['Peu à l’aise','À l’aise','Bon dribbleur','Excellent dribbleur']],
  ['defending','DEF · Défense',['Défense faible','Défense correcte','Bon défenseur','Excellent défenseur']],
  ['physical','PHY · Physique',['Physique faible','Physique correct','Solide','Très puissant']]
];
const futLevelValues = [20,40,60,80];

function futPlayerCoachFieldsLegacy(player, team) {
  const config = player.futSettingsByTeam?.[team?.id] || {};
  return `<div class="field full form-disclosure fut-coach-settings"><div class="form-section-heading"><span class="form-section-icon fut">★</span><span><b>Carte FUT · contrôle coach</b><small>Propre à ${esc(team?.name || 'l’équipe active')}</small></span></div><p>Laisse la note vide pour utiliser le calcul automatique. Les cartes Bronze, Argent et Or sont automatiques. Seul le coach peut attribuer une carte Bleue, Champion ou Rouge.</p><div class="fut-coach-fields">${field('futManualOverall','GEN manuelle',config.manualOverall??'','number','min="1" max="99" placeholder="Auto"')}${field('futAdjustment','Ajustement permanent',config.adjustment??0,'number','min="-10" max="10"')}<div class="field"><label>Carte spéciale attribuée par le coach</label><select name="futSpecialStyle"><option value="" ${!config.specialStyle?'selected':''}>Automatique</option><option value="blue" ${config.specialStyle==='blue'?'selected':''}>Bleue</option><option value="champion" ${config.specialStyle==='champion'?'selected':''}>Champion</option><option value="red" ${config.specialStyle==='red'?'selected':''}>Rouge</option></select></div></div></div>`;
}

function futRating(player, data = stats().get(player.id) || {}) {
  const matches = data.matchesPlayed || 0;
  const played = Math.max(1, matches);
  const per = key => (data[key] || 0) / played;
  const attributes = {
    pace: futClamp(49 + per('successfulDribbles') * 2.2 + per('defensiveReturns') * 1.5 + Math.min(played, 12) * .35),
    shooting: futClamp(40 + per('goals') * 13 + per('shotsOnTarget') * 3 + per('shots') * .8 +
      per('penaltiesScored') + per('woodwork') * .5 - per('chancesMissed') * 1.2 - per('penaltiesMissed') * 2),
    passing: futClamp(43 + per('assists') * 11 + per('keyPasses') * 3.2 +
      Math.min(10, per('passesCompleted') * .25) + per('throughBalls') * 1.1 + per('longPasses') * .5 +
      per('crossesCompleted') * .8 - per('passesFailed') * .5),
    dribbling: futClamp(45 + per('successfulDribbles') * 4 + per('keyPasses') * .8 -
      per('turnovers') * .7 - per('failedDribbles') - per('offsides') * .4),
    defending: futClamp(36 + per('tackles') * 3 + per('interceptions') * 3.2 + per('defensiveReturns') * 2 +
      per('recoveries') * 1.1 + per('clearances') * 2 + per('blocks') * 2 + per('goalLineClearances') * 2 +
      per('saves') * 2.4 + per('penaltySaves') * 3 + per('keeperWon') * 2 + per('keeperClaims') +
      per('keeperSweeps') - per('keeperLost') - per('keeperErrors') * 2 - per('tacklesMissed') -
      per('errorsToShot') * 2 - per('errorsToGoal') * 4 - per('ownGoals') * 3),
    physical: futClamp(47 + per('physicalDuelsWon') * 3 + per('defensiveReturns') * 1.2 +
      per('aerialWon') * .5 + per('foulsWon') * .4 - per('physicalDuelsLost') - per('fouls') * .3 +
      Math.min(played, 15) * .4)
  };
  const code = primaryPosition(player), keeper = isGoalkeeper(player), defensive = ['DC','DG','DD','DLD','DLG'].includes(code), midfield = ['MDC','MC','MOC','MD','MG'].includes(code);
  const weights = keeper ? [.04,.03,.18,.08,.48,.19] : defensive ? [.14,.05,.15,.09,.40,.17] : midfield ? [.13,.12,.27,.21,.14,.13] : [.20,.30,.15,.23,.04,.08];
  const discipline = per('yellowCards') * .3 + per('redCards') * 1.5 + per('whiteCards') * .4;
  const config = player.futSettingsByTeam?.[activeTeam()?.id] || {};
  for (const [key] of futLevels) if (futLevelValues.includes(Number(config.attributeLevels?.[key]))) attributes[key] = Number(config.attributeLevels[key]);
  const values = Object.values(attributes), automatic = futClamp(values.reduce((sum,value,index)=>sum+value*weights[index],0) +
    (data.coachAdjustment || 0) / Math.max(1, data.coachMatches || 0) - discipline);
  const adjusted = futClamp(automatic + (Number(config.adjustment)||0));
  const overall = config.manualOverall !== null && config.manualOverall !== undefined && config.manualOverall !== '' ? futClamp(config.manualOverall,1,99) : adjusted;
  const automaticTier = overall >= 75 ? 'gold' : overall >= 65 ? 'silver' : 'bronze', specialStyle=['blue','champion','red'].includes(config.specialStyle)?config.specialStyle:'';
  const tier = specialStyle || automaticTier;
  return { overall, automatic, tier, automaticTier, specialStyle, attributes, matches, manual: overall !== adjusted, adjustment:Number(config.adjustment)||0 };
}

function futMiniRating(player, rating = futRating(player)) {
  return `<button type="button" class="player-gen-badge ${rating.tier}" data-fut-player="${esc(player.id)}" title="Voir la carte FUT de ${esc(label(player))}" aria-label="Note générale ${rating.overall} de ${esc(label(player))}"><span>GEN</span><b>${rating.overall}</b></button>`;
}

function futCard(player, compact = false, rating = futRating(player)) {
  const a = rating.attributes, availability = playerAvailability(player), stateLabel = playerAvailabilityLabel(player);
  return `<article class="fut-card ${rating.tier} ${compact?'compact':''}" data-fut-card="${esc(player.id)}">
    <div class="fut-card-glow"></div><header><div class="fut-card-meta"><b>${rating.overall}</b><span>GEN</span><em>${esc(primaryPosition(player)||'—')}</em>${logo(club(player.clubId||ownClub()),'fut-club-logo')}</div></header>
    <div class="fut-player-image">${photo(player.photo,label(player),'fut-player-photo')}</div>${availability.status!=='available'?`<span class="fut-status-pill ${availability.status}">${availability.status==='injured'?'⚕ ':availability.status==='suspended'?'⛔ ':'! '}${stateLabel}</span>`:''}
    <h3>${esc(label(player))}</h3><div class="fut-divider"></div>
    <div class="fut-attributes"><span><b>${a.pace}</b> VIT</span><span><b>${a.shooting}</b> TIR</span><span><b>${a.passing}</b> PAS</span><span><b>${a.dribbling}</b> DRI</span><span><b>${a.defending}</b> DEF</span><span><b>${a.physical}</b> PHY</span></div>
    ${rating.specialStyle?`<small class="fut-card-mode">CARTE ${rating.specialStyle==='blue'?'BLEUE':rating.specialStyle==='champion'?'CHAMPION':'ROUGE'} · COACH</small>`:rating.manual?'<small class="fut-card-mode">NOTE COACH</small>':rating.adjustment?`<small class="fut-card-mode">AJUSTEMENT ${rating.adjustment>0?'+':''}${rating.adjustment}</small>`:'<small class="fut-card-mode">CALCUL AUTOMATIQUE</small>'}
  </article>`;
}

function futCardsPage() {
  const players = roster();
  if (!players.length) return `${header('Cartes <span>FUT.</span>','Les notes évoluent avec les performances.')}<section class="panel fut-empty">Ajoute d’abord des joueurs à cette équipe.</section>`;
  if (!players.some(player=>player.id===futSelectedPlayerId)) futSelectedPlayerId=players[0].id;
  const totals = stats();
  const selected=players.find(player=>player.id===futSelectedPlayerId),rating=futRating(selected, totals.get(selected.id));
  return `${header('Cartes <span>FUT.</span>','Une lecture ludique des performances de l’équipe.',`<span class="season-tag">★ ${esc(activeTeam()?.name||'ÉQUIPE')}</span>`)}<div class="fut-page">
    <section class="panel fut-feature"><div class="fut-feature-card">${futCard(selected, false, rating)}</div><div class="fut-feature-info"><span class="panel-label">CARTE SÉLECTIONNÉE</span><h2>${esc(label(selected))}</h2><p>Note calculée sur ${rating.matches} match${rating.matches>1?'s':''}, selon le poste ${esc(primaryPosition(selected)||'non défini')} et les faits enregistrés.</p><div class="fut-score-summary"><span><b>${rating.automatic}</b> Calcul</span><span><b>${rating.adjustment>0?'+':''}${rating.adjustment}</b> Coach</span><span><b>${rating.overall}</b> GEN finale</span></div><div class="fut-feature-actions"><button class="btn-primary" data-export-fut="${esc(selected.id)}">⬇ EXPORTER EN PNG</button><button class="btn-secondary" data-edit="player:${esc(selected.id)}">✎ AJUSTER LA NOTE</button></div><small>Bronze &lt; 65 · Argent 65–74 · Or ≥ 75 · Bleue, Champion et Rouge uniquement sur décision du coach.</small></div></section>
    <section class="panel fut-collection"><div class="panel-heading"><div><span class="panel-label">COLLECTION DE L’ÉQUIPE</span><h2>Toutes les cartes</h2></div><span>${players.length} joueurs</span></div><div class="fut-card-grid">${players.map(player=>`<button type="button" class="fut-card-choice ${player.id===selected.id?'active':''}" data-fut-player="${esc(player.id)}">${futCard(player, true, futRating(player, totals.get(player.id)))}</button>`).join('')}</div></section>
  </div>`;
}

function futImage(source) { return new Promise(resolve=>{ if(!source)return resolve(null);const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>resolve(null);img.src=source; }); }
function futBackgroundFile(tier){return {bronze:'FUT-bronze.png',silver:'FUT-argent.png',gold:'FUT-or.png',blue:'FUT-bleu.png',champion:'FUT-champion.png',red:'FUT-red.png'}[tier]||'FUT-bronze.png'}
async function futExportCard(player) {
  const rating=futRating(player),a=rating.attributes,canvas=document.createElement('canvas');canvas.width=900;canvas.height=1256;const ctx=canvas.getContext('2d'),background=await futImage(`../img/fut/${futBackgroundFile(rating.tier)}`),textColor={bronze:'#ffd4ad',silver:'#101820',gold:'#2b210b',blue:'#fff09a',champion:'#fff0a0',red:'#ffffff'}[rating.tier]||'#fff';ctx.clearRect(0,0,900,1256);if(background)ctx.drawImage(background,0,0,900,1256);else{ctx.fillStyle='#273550';ctx.fillRect(0,0,900,1256)}ctx.fillStyle=textColor;ctx.textAlign='center';ctx.font='900 118px "Arial Narrow",Arial';ctx.fillText(String(rating.overall),205,240);ctx.font='900 34px "Arial Narrow",Arial';ctx.fillText('GEN',205,286);ctx.font='900 43px "Arial Narrow",Arial';ctx.fillText(primaryPosition(player)||'—',205,340);
  const image=await futImage(imageUrl(player.photo));if(image){const box={x:255,y:70,w:590,h:620},ratio=Math.min(box.w/image.width,box.h/image.height),w=image.width*ratio,h=image.height*ratio;ctx.save();ctx.beginPath();ctx.rect(box.x,box.y,box.w,box.h);ctx.clip();ctx.drawImage(image,box.x+(box.w-w)/2,box.y+box.h-h,w,h);ctx.restore()}const badge=await futImage(imageUrl(club(player.clubId||ownClub())?.logo));if(badge){const ratio=Math.min(180/badge.width,180/badge.height),w=badge.width*ratio,h=badge.height*ratio;ctx.drawImage(badge,205-w/2,365+(180-h)/2,w,h)}
  ctx.fillStyle=textColor;ctx.shadowColor='#00000044';ctx.shadowBlur=rating.tier==='silver'||rating.tier==='gold'?0:4;ctx.font='900 58px "Arial Narrow",Arial';ctx.fillText(label(player).toUpperCase(),450,770);ctx.shadowBlur=0;ctx.fillRect(165,795,570,4);const columns=[[['VIT',a.pace],['TIR',a.shooting],['PAS',a.passing]],[['DRI',a.dribbling],['DEF',a.defending],['PHY',a.physical]]];ctx.font='900 48px "Arial Narrow",Arial';columns.forEach((column,col)=>column.forEach(([name,value],row)=>{const x=col?510:390;ctx.textAlign=col?'left':'right';ctx.fillText(`${value}  ${name}`,x,860+row*76)}));ctx.textAlign='center';ctx.font='850 25px "Arial Narrow",Arial';ctx.fillText(activeSeasonName(),450,1115);
  return window.stadium.exportImage(canvas.toDataURL('image/png'),`SR1-Foot-Carte-FUT-${label(player)}.png`);
}

content.addEventListener('click',async event=>{const selectPlayer=event.target.closest('[data-fut-player]');if(selectPlayer){event.preventDefault();event.stopImmediatePropagation();futSelectedPlayerId=selectPlayer.dataset.futPlayer;page='fut';render();return}const exportButton=event.target.closest('[data-export-fut]');if(exportButton){event.preventDefault();event.stopImmediatePropagation();const player=state.players.find(item=>item.id===exportButton.dataset.exportFut);if(!player)return;exportButton.disabled=true;try{const result=await futExportCard(player);if(!result.canceled)message('Carte FUT enregistrée en PNG.')}catch(error){message(`Export impossible : ${error.message}`)}finally{exportButton.disabled=false}}},true);

function futPlayerCoachFields(player, team) {
  const stateInfo=playerAvailability(player,team?.id);
  const availability=`<div class="field full player-availability-settings"><div class="form-section-heading"><span class="form-section-icon">⚕</span><span><b>État actuel du joueur</b><small>Visible dans l’effectif et la composition</small></span></div>${select('availabilityStatus','État',[['available','Disponible'],['injured','Blessé'],['suspended','Suspendu'],['unavailable','Indisponible']],stateInfo.status)}${field('availabilitySince','Depuis le',stateInfo.since||'','date')}${field('availabilityNote','Détail',stateInfo.note||'','text','placeholder="Ex. Entorse · retour prévu le 18/12"')}</div>`;
  const config=player.futSettingsByTeam?.[team?.id]||{};
  const levels=`<div class="field full fut-level-settings"><div class="form-section-heading"><span class="form-section-icon fut">★</span><span><b>Caractéristiques FUT</b><small>Choisis un niveau par capacité, ou laisse le calcul des matchs.</small></span></div><p>Chaque choix fixe la statistique à 20, 40, 60 ou 80. La note GEN est recalculée selon le poste.</p><div class="fut-level-grid">${futLevels.map(([key,title,names])=>`<div class="field"><label for="fut-level-${key}">${title}</label><select id="fut-level-${key}" name="futLevel_${key}"><option value="">Calcul automatique</option>${names.map((name,index)=>`<option value="${futLevelValues[index]}" ${Number(config.attributeLevels?.[key])===futLevelValues[index]?'selected':''}>${name} · ${futLevelValues[index]}</option>`).join('')}</select></div>`).join('')}</div></div>`;
  return availability+levels+`<details class="field full fut-advanced"><summary>Options avancées · GEN et carte spéciale</summary>${futPlayerCoachFieldsLegacy(player,team)}</details>`;
}
