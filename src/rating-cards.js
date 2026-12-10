/* Cartes joueurs : calcul local à partir des données de l'équipe et de la saison actives. */
let ratingSelectedPlayerId = '';
const ratingClamp = (value, min = 20, max = 99) => Math.max(min, Math.min(max, Math.round(Number(value) || 0)));
const ratingMetricFields = [
  ['shots','Tirs','🎯'],['shotsOnTarget','Cadrés','🥅'],['keyPasses','Passes clés','✦'],['successfulDribbles','Dribbles','〽'],
  ['tackles','Tacles','🛡'],['interceptions','Interceptions','⚡'],['defensiveReturns','Retours déf.','↩'],['clearances','Sauvetages','🚧'],
  ['saves','Arrêts','🧤'],['physicalDuelsWon','Duels gagnés','💪'],['coachAdjustment','Bonus / malus','±']
];
const ratingLevels = [
  ['pace','VIT · Vitesse',['Lent','Normal','Rapide','Très rapide']],
  ['shooting','TIR · Tir',['Tir faible','Tir correct','Bon tireur','Excellent tireur']],
  ['passing','PAS · Passe',['Passes imprécises','Passes correctes','Bon passeur','Excellent passeur']],
  ['dribbling','DRI · Dribble',['Peu à l’aise','À l’aise','Bon dribbleur','Excellent dribbleur']],
  ['defending','DEF · Défense',['Défense faible','Défense correcte','Bon défenseur','Excellent défenseur']],
  ['physical','PHY · Physique',['Physique faible','Physique correct','Solide','Très puissant']]
];
const ratingLevelValues = [20,40,60,80];

const ratingSettings = player => player?.ratingSettingsByTeam ?? player?.futSettingsByTeam ?? {};

function ratingPlayerCoachFieldsLegacy(player, team) {
  const config = ratingSettings(player)[team?.id] || {};
  return `<div class="field full form-disclosure rating-coach-settings"><div class="form-section-heading"><span class="form-section-icon rating">★</span><span><b>Carte joueur · contrôle coach</b><small>Propre à ${esc(team?.name || 'l’équipe active')}</small></span></div><p>Laisse la note vide pour utiliser le calcul automatique. Les cartes Bronze, Argent et Or sont automatiques. Seul le coach peut attribuer une carte Bleue, Champion ou Rouge.</p><div class="rating-coach-fields">${field('ratingManualOverall','Note manuelle',config.manualOverall??'','number','min="1" max="99" placeholder="Auto"')}${field('ratingAdjustment','Ajustement permanent',config.adjustment??0,'number','min="-10" max="10"')}<div class="field"><label>Carte spéciale attribuée par le coach</label><select name="ratingSpecialStyle"><option value="" ${!config.specialStyle?'selected':''}>Automatique</option><option value="blue" ${config.specialStyle==='blue'?'selected':''}>Bleue</option><option value="champion" ${config.specialStyle==='champion'?'selected':''}>Champion</option><option value="red" ${config.specialStyle==='red'?'selected':''}>Rouge</option></select></div></div></div>`;
}

function playerRating(player, data = stats().get(player.id) || {}) {
  const matches = data.matchesPlayed || 0;
  const played = Math.max(1, matches);
  const per = key => (data[key] || 0) / played;
  const attributes = {
    pace: ratingClamp(49 + per('successfulDribbles') * 2.2 + per('defensiveReturns') * 1.5 + Math.min(played, 12) * .35),
    shooting: ratingClamp(40 + per('goals') * 13 + per('shotsOnTarget') * 3 + per('shots') * .8 +
      per('penaltiesScored') + per('woodwork') * .5 - per('chancesMissed') * 1.2 - per('penaltiesMissed') * 2),
    passing: ratingClamp(43 + per('assists') * 11 + per('keyPasses') * 3.2 +
      Math.min(10, per('passesCompleted') * .25) + per('throughBalls') * 1.1 + per('longPasses') * .5 +
      per('crossesCompleted') * .8 - per('passesFailed') * .5),
    dribbling: ratingClamp(45 + per('successfulDribbles') * 4 + per('keyPasses') * .8 -
      per('turnovers') * .7 - per('failedDribbles') - per('offsides') * .4),
    defending: ratingClamp(36 + per('tackles') * 3 + per('interceptions') * 3.2 + per('defensiveReturns') * 2 +
      per('recoveries') * 1.1 + per('clearances') * 2 + per('blocks') * 2 + per('goalLineClearances') * 2 +
      per('saves') * 2.4 + per('penaltySaves') * 3 + per('keeperWon') * 2 + per('keeperClaims') +
      per('keeperSweeps') - per('keeperLost') - per('keeperErrors') * 2 - per('tacklesMissed') -
      per('errorsToShot') * 2 - per('errorsToGoal') * 4 - per('ownGoals') * 3),
    physical: ratingClamp(47 + per('physicalDuelsWon') * 3 + per('defensiveReturns') * 1.2 +
      per('aerialWon') * .5 + per('foulsWon') * .4 - per('physicalDuelsLost') - per('fouls') * .3 +
      Math.min(played, 15) * .4)
  };
  const code = primaryPosition(player), keeper = isGoalkeeper(player), defensive = ['DC','DG','DD','DLD','DLG'].includes(code), midfield = ['MDC','MC','MOC','MD','MG'].includes(code);
  const weights = keeper ? [.04,.03,.18,.08,.48,.19] : defensive ? [.14,.05,.15,.09,.40,.17] : midfield ? [.13,.12,.27,.21,.14,.13] : [.20,.30,.15,.23,.04,.08];
  const discipline = per('yellowCards') * .3 + per('redCards') * 1.5 + per('whiteCards') * .4;
  const config = ratingSettings(player)[activeTeam()?.id] || {};
  for (const [key] of ratingLevels) if (ratingLevelValues.includes(Number(config.attributeLevels?.[key]))) attributes[key] = Number(config.attributeLevels[key]);
  const values = Object.values(attributes), automatic = ratingClamp(values.reduce((sum,value,index)=>sum+value*weights[index],0) +
    (data.coachAdjustment || 0) / Math.max(1, data.coachMatches || 0) - discipline);
  const adjusted = ratingClamp(automatic + (Number(config.adjustment)||0));
  const overall = config.manualOverall !== null && config.manualOverall !== undefined && config.manualOverall !== '' ? ratingClamp(config.manualOverall,1,99) : adjusted;
  const automaticTier = overall >= 75 ? 'gold' : overall >= 65 ? 'silver' : 'bronze', specialStyle=['blue','champion','red'].includes(config.specialStyle)?config.specialStyle:'';
  const tier = specialStyle || automaticTier;
  return { overall, automatic, tier, automaticTier, specialStyle, attributes, matches, manual: overall !== adjusted, adjustment:Number(config.adjustment)||0 };
}

function ratingMiniRating(player, rating = playerRating(player)) {
  return `<button type="button" class="player-gen-badge ${rating.tier}" data-rating-player="${esc(player.id)}" title="Voir la carte joueur de ${esc(label(player))}" aria-label="Note générale ${rating.overall} de ${esc(label(player))}"><span>Note</span><b>${rating.overall}</b></button>`;
}

function ratingCard(player, compact = false, rating = playerRating(player)) {
  const a = rating.attributes, availability = playerAvailability(player), stateLabel = playerAvailabilityLabel(player);
  return `<article class="rating-card ${rating.tier} ${compact?'compact':''}" data-rating-card="${esc(player.id)}">
    <div class="rating-card-glow"></div><header><div class="rating-card-meta"><b>${rating.overall}</b><span>Note</span><em>${esc(primaryPosition(player)||'—')}</em>${logo(club(player.clubId||ownClub()),'rating-club-logo')}</div></header>
    <div class="rating-player-image">${photo(player.photo,label(player),'rating-player-photo')}</div>${availability.status!=='available'?`<span class="rating-status-pill ${availability.status}">${availability.status==='injured'?'⚕ ':availability.status==='suspended'?'⛔ ':'! '}${stateLabel}</span>`:''}
    <h3>${esc(label(player))}</h3><div class="rating-divider"></div>
    <div class="rating-attributes"><span><b>${a.pace}</b> VIT</span><span><b>${a.shooting}</b> TIR</span><span><b>${a.passing}</b> PAS</span><span><b>${a.dribbling}</b> DRI</span><span><b>${a.defending}</b> DEF</span><span><b>${a.physical}</b> PHY</span></div>
    ${rating.specialStyle?`<small class="rating-card-mode">CARTE ${rating.specialStyle==='blue'?'BLEUE':rating.specialStyle==='champion'?'CHAMPION':'ROUGE'} · COACH</small>`:rating.manual?'<small class="rating-card-mode">NOTE COACH</small>':rating.adjustment?`<small class="rating-card-mode">AJUSTEMENT ${rating.adjustment>0?'+':''}${rating.adjustment}</small>`:'<small class="rating-card-mode">CALCUL AUTOMATIQUE</small>'}
  </article>`;
}

function ratingCardsPage() {
  const players = roster();
  if (!players.length) return `${header('Cartes <span>joueurs.</span>','Les notes évoluent avec les performances.')}<section class="panel rating-empty">Ajoute d’abord des joueurs à cette équipe.</section>`;
  if (!players.some(player=>player.id===ratingSelectedPlayerId)) ratingSelectedPlayerId=players[0].id;
  const totals = stats();
  const selected=players.find(player=>player.id===ratingSelectedPlayerId),rating=playerRating(selected, totals.get(selected.id));
  return `${header('Cartes <span>joueurs.</span>','Une lecture ludique des performances de l’équipe.',`<span class="season-tag">★ ${esc(activeTeam()?.name||'ÉQUIPE')}</span>`)}<div class="rating-page">
    <section class="panel rating-feature"><div class="rating-feature-card">${ratingCard(selected, false, rating)}</div><div class="rating-feature-info"><span class="panel-label">CARTE SÉLECTIONNÉE</span><h2>${esc(label(selected))}</h2><p>Note calculée sur ${rating.matches} match${rating.matches>1?'s':''}, selon le poste ${esc(primaryPosition(selected)||'non défini')} et les faits enregistrés.</p><div class="rating-score-summary"><span><b>${rating.automatic}</b> Calcul</span><span><b>${rating.adjustment>0?'+':''}${rating.adjustment}</b> Coach</span><span><b>${rating.overall}</b> Note finale</span></div><div class="rating-feature-actions"><button class="btn-primary" data-export-rating="${esc(selected.id)}">⬇ EXPORTER EN PNG</button><button class="btn-secondary" data-edit="player:${esc(selected.id)}">✎ AJUSTER LA NOTE</button></div><small>Bronze &lt; 65 · Argent 65–74 · Or ≥ 75 · Bleue, Champion et Rouge uniquement sur décision du coach.</small></div></section>
    <section class="panel rating-collection"><div class="panel-heading"><div><span class="panel-label">COLLECTION DE L’ÉQUIPE</span><h2>Toutes les cartes</h2></div><span>${players.length} joueurs</span></div><div class="rating-card-grid">${players.map(player=>`<button type="button" class="rating-card-choice ${player.id===selected.id?'active':''}" data-rating-player="${esc(player.id)}">${ratingCard(player, true, playerRating(player, totals.get(player.id)))}</button>`).join('')}</div></section>
  </div>`;
}

function ratingImage(source) { return new Promise(resolve=>{ if(!source)return resolve(null);const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>resolve(null);img.src=source; }); }
async function ratingExportCard(player) {
  const rating = playerRating(player);
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 1256;
  const ctx = canvas.getContext('2d');
  const accent = { bronze:'#9a5331', silver:'#526477', gold:'#8a620a', blue:'#2e5daf', champion:'#6a46a0', red:'#a12e48' }[rating.tier];
  const [portrait, badge] = await Promise.all([
    ratingImage(imageUrl(player.photo)),
    ratingImage(imageUrl(club(player.clubId || ownClub())?.logo))
  ]);
  ctx.fillStyle = '#f5f7fb';
  ctx.fillRect(0, 0, 900, 1256);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 900, 18);
  ctx.font = 'bold 28px Segoe UI';
  ctx.fillText('SR1 FOOT  /  PROFIL JOUEUR', 56, 83);
  if (badge) {
    const scale = 76 / Math.max(badge.width, badge.height);
    ctx.drawImage(badge, 768, 39, badge.width * scale, badge.height * scale);
  }
  ctx.fillStyle = '#e5eaf3';
  ctx.fillRect(56, 125, 788, 570);
  if (portrait) {
    const scale = Math.min(788 / portrait.width, 570 / portrait.height);
    const width = portrait.width * scale, height = portrait.height * scale;
    ctx.drawImage(portrait, (900 - width) / 2, 125 + (570 - height) / 2, width, height);
  }
  ctx.fillStyle = '#18243a';
  ctx.font = 'bold 52px Segoe UI';
  ctx.fillText(label(player), 56, 770, 788);
  ctx.fillStyle = accent;
  ctx.font = 'bold 30px Segoe UI';
  ctx.fillText(`${primaryPosition(player) || 'Poste libre'}  ·  Note ${rating.overall} / 99`, 56, 823, 788);
  const labels = ['Vitesse', 'Tir', 'Passe', 'Dribble', 'Défense', 'Physique'];
  Object.values(rating.attributes).forEach((value, index) => {
    const x = 56 + (index % 2) * 402, y = 865 + Math.floor(index / 2) * 88;
    ctx.fillStyle = '#fff';
    ctx.fillRect(x, y, 386, 72);
    ctx.fillStyle = '#18243a';
    ctx.font = '28px Segoe UI';
    ctx.textAlign = 'left';
    ctx.fillText(labels[index], x + 20, y + 46);
    ctx.fillStyle = accent;
    ctx.font = 'bold 30px Segoe UI';
    ctx.textAlign = 'right';
    ctx.fillText(String(value), x + 366, y + 46);
  });
  ctx.textAlign = 'left';
  ctx.fillStyle = '#526477';
  ctx.font = '24px Segoe UI';
  ctx.fillText(activeSeasonName(), 56, 1196, 788);
  return window.stadium.exportImage(canvas.toDataURL('image/png'),`SR1FOOT-Carte-Joueur-${label(player)}.png`);
}

content.addEventListener('click',async event=>{const selectPlayer=event.target.closest('[data-rating-player]');if(selectPlayer){event.preventDefault();event.stopImmediatePropagation();ratingSelectedPlayerId=selectPlayer.dataset.ratingPlayer;page='rating';render();return}const exportButton=event.target.closest('[data-export-rating]');if(exportButton){event.preventDefault();event.stopImmediatePropagation();const player=state.players.find(item=>item.id===exportButton.dataset.exportRating);if(!player)return;exportButton.disabled=true;try{const result=await ratingExportCard(player);if(!result.canceled)message('Carte joueur enregistrée en PNG.')}catch(error){message(`Export impossible : ${error.message}`)}finally{exportButton.disabled=false}}},true);

function ratingPlayerCoachFields(player, team) {
  const stateInfo=playerAvailability(player,team?.id);
  const availability=`<div class="field full player-availability-settings"><div class="form-section-heading"><span class="form-section-icon">⚕</span><span><b>État actuel du joueur</b><small>Visible dans l’effectif et la composition</small></span></div>${select('availabilityStatus','État',[['available','Disponible'],['injured','Blessé'],['suspended','Suspendu'],['unavailable','Indisponible']],stateInfo.status)}${field('availabilitySince','Depuis le',stateInfo.since||'','date')}${field('availabilityNote','Détail',stateInfo.note||'','text','placeholder="Ex. Entorse · retour prévu le 18/12"')}</div>`;
  const config=ratingSettings(player)[team?.id]||{};
  const levels=`<div class="field full rating-level-settings"><div class="form-section-heading"><span class="form-section-icon rating">★</span><span><b>Caractéristiques du joueur</b><small>Choisis un niveau par capacité, ou laisse le calcul des matchs.</small></span></div><p>Chaque choix fixe la statistique à 20, 40, 60 ou 80. La note générale est recalculée selon le poste.</p><div class="rating-level-grid">${ratingLevels.map(([key,title,names])=>`<div class="field"><label for="rating-level-${key}">${title}</label><select id="rating-level-${key}" name="ratingLevel_${key}"><option value="">Calcul automatique</option>${names.map((name,index)=>`<option value="${ratingLevelValues[index]}" ${Number(config.attributeLevels?.[key])===ratingLevelValues[index]?'selected':''}>${name} · ${ratingLevelValues[index]}</option>`).join('')}</select></div>`).join('')}</div></div>`;
  return availability+levels+`<details class="field full rating-advanced"><summary>Options avancées · note et carte spéciale</summary>${ratingPlayerCoachFieldsLegacy(player,team)}</details>`;
}
