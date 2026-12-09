/* Modèle métier : un club possède plusieurs équipes et un joueur peut appartenir
   à plusieurs équipes du même club. Les statistiques restent propres à l'équipe. */
function playerTeamIds(player) {
  return [...new Set([...(Array.isArray(player?.teamIds) ? player.teamIds : []), player?.teamId].filter(Boolean))];
}
function playerAvailability(player, teamId=activeTeam()?.id) {
  return player?.availabilityByTeam?.[teamId] || {status:'available', note:'', since:''};
}
function playerAvailabilityLabel(player, teamId=activeTeam()?.id) {
  return {available:'Disponible', injured:'Blessé', suspended:'Suspendu', unavailable:'Indisponible'}[playerAvailability(player,teamId).status] || 'Disponible';
}
function playerBelongsToTeam(player, teamId) {
  return Boolean(teamId && playerTeamIds(player).includes(teamId));
}
function teamsForClub(clubId) {
  return state.teams.filter(team => team.clubId === clubId);
}
function managedClubs() {
  const ids = new Set(state.teams.map(team => team.clubId));
  return state.clubs.filter(item => ids.has(item.id));
}
function playerClubId(player) {
  if (player?.clubId) return player.clubId;
  const team = state.teams.find(item => playerTeamIds(player).includes(item.id));
  return team?.clubId || '';
}
function playerSeasonForTeam(player, teamId) {
  return player?.teamSeasons?.[teamId] ?? (player?.teamId === teamId ? (player.seasonId || '') : '');
}
function manualStatsForTeam(player, teamId) {
  if (player?.manualStatsByTeam && Object.hasOwn(player.manualStatsByTeam, teamId)) return player.manualStatsByTeam[teamId] || {};
  return player?.teamId === teamId ? (player.manualStats || {}) : {};
}
function playerStatBaseline(player, teamId) {
  const values = manualStatsForTeam(player, teamId);
  return {
    values, throughDate: player?.manualStatsThroughByTeam?.[teamId] || ''
  };
}
function teamDescription(team) {
  return [team?.category, team?.level, team?.format].filter(Boolean).join(' · ') || 'Équipe du club';
}
function teamForm(team={}) {
  const selectedClub = team.clubId || activeTeam()?.clubId || state.settings.mainClubId || '';
  return formWrap('team-form', `<div class="field full team-form-intro"><span>👥</span><div><b>Une équipe appartient à un seul club</b><small>Ses matchs, saisons, compositions et statistiques restent indépendants des autres équipes.</small></div></div>${select('clubId','Club associé *',clubOptions(),selectedClub)}${field('name','Nom de l’équipe *',team.name,'text','required placeholder="Ex. Seniors 2"')}${select('category','Catégorie',[['Seniors','Seniors'],['Vétérans','Vétérans'],['U20','U20'],['U18','U18'],['U17','U17'],['U15','U15'],['Féminines','Féminines'],['Loisir','Loisir'],['Autre','Autre']],team.category)}${field('level','Niveau / championnat',team.level,'text','placeholder="Ex. D5, Ligue 1, Régional 2"')}${select('format','Format',[['Football à 11','Football à 11'],['Football à 8','Football à 8'],['Football à 7','Football à 7'],['Futsal','Futsal'],['Autre','Autre']],team.format || 'Football à 11')}`);
}
function clubTeamsManager() {
  const cards = managedClubs().map(item => {
    const teams = teamsForClub(item.id);
    return `<article class="club-teams-card ${item.id===ownClub()?'active':''}"><header>${logo(item,'club-teams-logo')}<div><small>CLUB</small><h3>${esc(item.name)}</h3><span>${teams.length} équipe${teams.length>1?'s':''}</span></div><button type="button" class="club-add-team" data-new="team" data-club-id="${esc(item.id)}">＋ ÉQUIPE</button></header><div class="club-teams-list">${teams.map(team=>`<div class="club-team-row ${team.id===activeTeam()?.id?'active':''}"><button type="button" data-team="${esc(team.id)}"><span><b>${esc(team.name)}</b><small>${esc(teamDescription(team))}</small></span><i>${team.id===activeTeam()?.id?'✓ CHARGÉE':'CHARGER'}</i></button><button type="button" class="team-edit-button" data-edit-team="${esc(team.id)}" title="Modifier l’équipe">✎</button></div>`).join('')}</div></article>`;
  }).join('');
  return cards || '<div class="empty-inline">Aucune équipe créée. Commence par créer un club puis son équipe.</div>';
}
