const fdmContent = document.getElementById('fdm-content');
const fdmStatus = document.getElementById('fdm-status');
let fdmData, fdmTeamId = '', fdmMatchId = '', fdmPlayerId = '', fdmPending = false;
let fdmSheet = null, fdmSubstitution = false, fdmToastTimer;
let fdmRosterPage = 0, fdmActionGroup = 0, fdmView = 'actions';

function fdmFitRoster() {
  const grid = fdmContent.querySelector('.fdm-lineup .fdm-roster');
  if (!grid?.clientWidth || !grid.firstElementChild) return;
  const cards = [...grid.children];
  cards[0].hidden = false;
  const pager = fdmContent.querySelector('.fdm-roster-pages');
  const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
  const available = grid.parentElement.getBoundingClientRect().bottom - grid.getBoundingClientRect().top - 14;
  const rowHeight = cards[0].getBoundingClientRect().height + 8;
  let capacity = columns * Math.max(1, Math.floor((available + 8) / rowHeight));
  pager.hidden = cards.length <= capacity;
  if (!pager.hidden) capacity = columns * Math.max(1, Math.floor((available - 48 + 8) / rowHeight));
  const pageCount = Math.ceil(cards.length / capacity);
  fdmRosterPage = Math.min(fdmRosterPage, pageCount - 1);
  cards.forEach((card, index) => {
    card.hidden = Math.floor(index / capacity) !== fdmRosterPage;
  });
  pager.querySelector('span').textContent = `${fdmRosterPage + 1} / ${pageCount}`;
  pager.querySelector('[data-page-step="-1"]').disabled = fdmRosterPage === 0;
  pager.querySelector('[data-page-step="1"]').disabled = fdmRosterPage === pageCount - 1;
}

const fdmEsc = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const fdmName = player => {
  const nickname = player?.nickname?.trim();
  const firstName = player?.firstName?.trim();
  const lastName = player?.lastName?.trim();
  if (nickname) return nickname;
  if (lastName && firstName) return `${lastName} ${firstName.charAt(0).toUpperCase()}.`;
  return lastName || firstName || 'Joueur';
};
const fdmClub = id => fdmData.clubs.find(item => item.id === id)?.name || 'Club';
const fdmPlayer = id => fdmData.players.find(item => item.id === id);
const fdmCurrent = () => fdmData.matches.find(item => item.id === fdmMatchId);
const fdmTeam = () => fdmData.teams.find(item => item.id === fdmTeamId);
const fdmActiveSeason = teamId => fdmData.settings[0]?.activeSeasons?.[teamId] || '';
const fdmActionGroups = [
  { title: 'Attaque', icon: '⚡', actions: [['goal', 'But'], ['assist', 'Passe décisive'], ['shotOnTarget', 'Tir cadré']] },
  { title: 'Défense', icon: '🛡', actions: [['recovery', 'Récupération'], ['turnover', 'Perte de balle'], ['save', 'Arrêt'], ['injury', 'Blessure']] },
  { title: 'Arbitrage', icon: '⚑', actions: [['foul', 'Faute'], ['yellow', 'Carton jaune'], ['red', 'Carton rouge'], ['white', 'Carton blanc'], ['opponentGoal', 'But adverse']] },
  { title: 'Coaching', icon: '♟', actions: [['substitution', 'Remplacement'], ['playerEnter', 'Entrée'], ['playerExit', 'Sortie']] }
];

function fdmMatches(team) {
  if (!team) return [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const order = match => {
    if (match.liveStarted && match.status !== 'played') return 0;
    if (match.status !== 'played' && match.date && new Date(`${match.date}T12:00:00`) >= today) return 1;
    return match.status !== 'played' ? 2 : 3;
  };
  return fdmData.matches.filter(match =>
    (!match.teamId || match.teamId === team.id) && (match.seasonId || '') === fdmActiveSeason(team.id) &&
    [match.homeClubId, match.awayClubId].includes(team.clubId)
  ).sort((a, b) => order(a) - order(b) || (order(a) === 1 ? 1 : -1) * (a.date || '').localeCompare(b.date || ''));
}

function fdmRoster(match) {
  return fdmData.players.filter(player =>
    (player.teamId === fdmTeamId || player.teamIds?.includes(fdmTeamId)) &&
    (player.teamSeasons?.[fdmTeamId] ?? (player.teamId === fdmTeamId ? player.seasonId || '' : '')) === (match.seasonId || '')
  ).sort((a, b) => fdmName(a).localeCompare(fdmName(b), 'fr'));
}

function fdmLineup(match) {
  const formation = fdmData.formations.find(item => item.matchId === match.id && item.teamId === fdmTeamId &&
    (item.seasonId || '') === (match.seasonId || ''));
  return liveLineupFor(match, formation, fdmRoster(match).map(player => player.id));
}

function fdmClockText(seconds) {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function fdmOption(id, value, selected) {
  return `<option value="${fdmEsc(id)}" ${id === selected ? 'selected' : ''}>${fdmEsc(value)}</option>`;
}

function fdmFixtureLabel(match) {
  const date = match.date ? new Date(`${match.date}T12:00:00`).toLocaleDateString('fr-FR') : 'Sans date';
  return `${date} · ${fdmClub(match.homeClubId)} – ${fdmClub(match.awayClubId)}${match.status === 'played' ? ' · Terminé' : ''}`;
}

function fdmPhoto(player) {
  const source = player.photo;
  const valid = typeof source === 'string' && (/^img\/joueurs\/[\w.-]+\.(png|jpe?g|webp)$/i.test(source) || /^data:image\/(png|jpeg|webp);base64,/i.test(source));
  return valid ? `<img class="fdm-player-photo" src="${fdmEsc(source.startsWith('img/') ? `../${source}` : source)}" alt="">`
    : `<span class="fdm-player-photo" aria-hidden="true">${fdmEsc(fdmName(player).slice(0, 2).toUpperCase())}</span>`;
}

function fdmPlayerTile(id, { actor = 'player', selected = false, disabled = false, tag = '' } = {}) {
  const player = fdmPlayer(id);
  if (!player) return '';
  const role = playerCategory(player);
  const roleClass = { Gardien: 'keeper', Défenseur: 'defense', Milieu: 'midfield', Attaquant: 'attack', 'À définir': 'unknown' }[role] || 'unknown';
  return `<button type="button" class="fdm-player fdm-role-${roleClass}" data-${actor}="${fdmEsc(id)}" aria-pressed="${selected}" ${disabled ? 'disabled' : ''}>
    ${fdmPhoto(player)}<span><strong>${fdmEsc(fdmName(player))}</strong><small>${fdmEsc(primaryPosition(player) || '—')}${tag ? ` · ${tag}` : ''}</small></span></button>`;
}

function fdmRosterGroups(ids, options = {}) {
  if (!ids.length) return '';
  return `<div class="fdm-roster">${ids.map(id => {
    const tileOptions = { ...options, selected: options.selected?.(id), tag: options.tag?.(id) };
    return fdmPlayerTile(id, tileOptions);
  }).join('')}</div>`;
}

function fdmActionButton(id, title, disabled) {
  const action = matchEventTypes[id] || (id === 'assist' ? { icon: '✦', group: 'possession' } : { icon: '⚽', group: 'opponent' });
  const tone = ['yellow', 'red', 'white'].includes(id) ? id : action.group;
  return `<button class="fdm-action ${tone}" type="button" data-action="${id}" ${disabled ? 'disabled' : ''}><b aria-hidden="true">${action.icon}</b><span>${title}</span></button>`;
}

function fdmHistory(match, clubId) {
  const history = matchTimeline(match, clubId).slice(-8).reverse();
  if (!history.length) return '<p class="fdm-empty">Les actions apparaîtront ici.</p>';
  return `<ol class="fdm-history">${history.map(event => {
    const type = matchEventTypes[event.type];
    if (!type) return '';
    const player = event.playerId ? fdmName(fdmPlayer(event.playerId)) : event.playerName || (event.clubId && event.clubId !== clubId ? fdmClub(event.clubId) : '');
    const related = event.relatedPlayerId ? fdmName(fdmPlayer(event.relatedPlayerId)) : event.relatedPlayerName;
    const minute = event.minute == null ? '—' : `${event.minute}${event.added ? `+${event.added}` : ''}′`;
    return `<li><span class="fdm-event-time">${fdmEsc(minute)}</span><b aria-hidden="true">${type.icon}</b><span>
      <strong>${type.name}${event.type === 'goal' && related ? ' + passe' : ''}</strong>
      <small>${fdmEsc([player, related && (type.mode === 'substitution' ? `sortie ${related}` : related)].filter(Boolean).join(' · '))}</small>
    </span></li>`;
  }).join('')}</ol>`;
}

function fdmSheetDialog(match) {
  const names = ['Disponible', 'Titulaire', 'Remplaçant'];
  return `<div class="fdm-overlay"><section class="fdm-dialog" role="dialog" aria-modal="true" aria-labelledby="fdm-sheet-title">
    <header><h2 id="fdm-sheet-title">Feuille de match</h2><button class="fdm-btn" data-control="close">Fermer</button></header>
    <p>Chaque toucher passe à la sélection suivante. ${[...fdmSheet.players.values()].filter(status => status === 1).length} titulaires · ${[...fdmSheet.players.values()].filter(status => status === 2).length} remplaçants</p>
    <div class="fdm-roster">${fdmRoster(match).map(player => {
      const state = fdmSheet.players.get(player.id) || 0;
      return fdmPlayerTile(player.id, { actor: 'sheet-player', selected: state > 0, tag: names[state] });
    }).join('')}</div>
    <footer><label>Durée d’une mi-temps <select data-pick="half-minutes">${[20, 25, 30, 35, 40, 45, 50, 60].map(minutes =>
      fdmOption(minutes, `${minutes} min`, fdmSheet.halfMinutes)).join('')}</select></label>
      <button class="fdm-btn primary" data-control="save-sheet" ${fdmPending ? 'disabled' : ''}>Enregistrer la feuille</button></footer>
  </section></div>`;
}

function fdmRender() {
  if (!fdmData) return;
  const teams = fdmData.teams;
  if (!fdmTeam()) fdmTeamId = teams.find(team => team.id === fdmData.settings[0]?.activeTeamId)?.id || teams[0]?.id || '';
  const team = fdmTeam();
  const matches = fdmMatches(team);
  if (!matches.some(item => item.id === fdmMatchId)) {
    fdmMatchId = matches[0]?.id || '';
    fdmPlayerId = ''; fdmSheet = null; fdmSubstitution = false; fdmRosterPage = 0;
  }
  const match = fdmCurrent();
  const picker = `<header class="fdm-top"><div class="fdm-brand"><strong>SR1 Foot</strong><span>Tablette mode</span></div>
    <label>Équipe<select data-pick="team" ${fdmPending || !teams.length ? 'disabled' : ''}>${teams.map(item => fdmOption(item.id, item.name, fdmTeamId)).join('')}</select></label>
    <label>Rencontre<select data-pick="match" ${fdmPending || !matches.length ? 'disabled' : ''}>${matches.map(item => fdmOption(item.id, fdmFixtureLabel(item), fdmMatchId)).join('')}</select></label></header>`;
  if (!match || !team) {
    fdmContent.innerHTML = `${picker}<main class="fdm-empty">Crée une rencontre dans SR1 Foot pour l’ouvrir ici.</main>`;
    return;
  }
  const ended = match.status === 'played', stopped = liveClockFor(match).phase === 'ended';
  const clock = liveClockFor(match), lineup = fdmLineup(match);
  const progress = match.liveStarted ? liveLineupProgress({ ...match, liveLineup: lineup }, team.clubId)
    : { onPitch: new Set(lineup.starters), totals: new Map() };
  const participants = [...lineup.starters, ...lineup.bench].filter(id => fdmPlayer(id));
  if (!participants.includes(fdmPlayerId)) { fdmPlayerId = ''; fdmSubstitution = false; }
  const primary = participants.filter(id => progress.onPitch.has(id));
  const secondary = participants.filter(id => !progress.onPitch.has(id));
  const score = ended && matchHasScore(match) ? { home: match.homeScore, away: match.awayScore } : liveScore(match, team.clubId);
  const recentGoal = matchTimeline(match, team.clubId).filter(event => event.type === 'goal' && event.clubId === team.clubId).at(-1);
  const onPitch = progress.onPitch.has(fdmPlayerId);
  const blocked = ended || stopped || fdmPending || !match.liveStarted;
  const requiresPitch = ['goal', 'assist', 'shotOnTarget', 'save', 'recovery', 'turnover', 'foul'];
  const disabledFor = id => Boolean(blocked || (id !== 'opponentGoal' && !fdmPlayerId) ||
    (requiresPitch.includes(id) && !onPitch) || (id === 'assist' && (!recentGoal || recentGoal.relatedPlayerId || recentGoal.playerId === fdmPlayerId)) ||
    (id === 'substitution' && (!onPitch || !secondary.length)) || (id === 'playerEnter' && onPitch) || (id === 'playerExit' && !onPitch));
  const clockLabel = clock.startedAt !== null ? 'Pause' : clock.phase === 'break' ? 'Reprendre en 2e mi-temps' : match.liveStarted ? 'Reprendre' : 'Démarrer';
  const season = fdmData.seasons.find(item => item.id === match.seasonId)?.name;
  const isLocked = match.liveStarted || ended || fdmPending;
  fdmContent.innerHTML = `${picker}
    <section class="fdm-board" aria-label="Score et chronomètre">
      <div class="fdm-club"><strong>${fdmEsc(fdmClub(match.homeClubId))}</strong><small>Domicile</small></div>
      <div class="fdm-score">${score.home} <span>–</span> ${score.away}</div>
      <div class="fdm-club"><strong>${fdmEsc(fdmClub(match.awayClubId))}</strong><small>Visiteur</small></div>
      <div class="fdm-clock"><span data-clock-value>${fdmClockText(liveDisplaySeconds(clock))}</span><small>${ended || stopped ? 'Terminé' : clock.phase === 'break' ? 'Mi-temps' : clock.phase === 'second' ? '2e mi-temps' : '1re mi-temps'}</small></div>
      <div class="fdm-clock-actions">
        <button class="fdm-btn primary" data-control="clock" ${ended || stopped || fdmPending || !lineup.starters.length ? 'disabled' : ''}>${clockLabel}</button>
        <button class="fdm-btn" data-control="half" ${blocked || clock.phase !== 'first' ? 'disabled' : ''}>Mi-temps</button>
        <button class="fdm-btn" data-control="stop" ${blocked ? 'disabled' : ''}>Fin du chrono</button>
        <button class="fdm-btn" data-control="clock-reset" ${ended || fdmPending ? 'disabled' : ''}>Repartir à 0</button>
        <button class="fdm-btn" data-control="clock-set" ${ended || fdmPending ? 'disabled' : ''}>Régler le temps</button>
      </div>
    </section>
    <nav class="fdm-views" aria-label="Panneaux">${[['players', 'Joueurs'], ['actions', 'Actions'], ['log', 'Journal']].map(([view, title]) =>
      `<button class="fdm-btn" data-view="${view}" aria-pressed="${fdmView === view}">${title}</button>`).join('')}</nav>
    <main class="fdm-layout" data-view="${fdmView}">
      <section class="fdm-panel fdm-lineup">
        <header><h2>Joueurs</h2><button class="fdm-btn" data-control="sheet" ${isLocked ? 'disabled' : ''}>Feuille de match</button></header>
        ${season ? `<small class="fdm-season">${fdmEsc(season)}</small>` : ''}
        ${participants.length ? `
          ${fdmSubstitution ? '<h3>Choisis le joueur entrant</h3>' : ''}
          ${fdmRosterGroups(fdmSubstitution ? secondary : [...primary, ...secondary], {
            selected: id => id === fdmPlayerId, actor: fdmSubstitution ? 'incoming' : 'player',
            disabled: fdmPending, tag: id => secondary.includes(id) ? 'Banc' : ''
          }) || '<p class="fdm-empty">Aucun joueur sur le banc.</p>'}
          <div class="fdm-roster-pages" hidden><button class="fdm-btn" data-page-step="-1">Précédent</button><span></span><button class="fdm-btn" data-page-step="1">Suivant</button></div>`
          : '<p class="fdm-empty">Sélectionne les titulaires et les remplaçants dans la feuille de match.</p>'}
      </section>
      <section class="fdm-panel fdm-actions">
        <header><h2>Actions</h2><span>${ended || stopped ? 'Match terminé' : !match.liveStarted ? 'Démarre le chrono' : fdmPlayerId ? fdmEsc(fdmName(fdmPlayer(fdmPlayerId))) : 'Choisis un joueur'}</span></header>
        ${fdmSubstitution ? '<button class="fdm-btn" data-control="cancel-substitution">Annuler le remplacement</button>' : ''}
        <nav class="fdm-action-tabs" aria-label="Catégories d’actions">${fdmActionGroups.map((group, index) =>
          `<button class="fdm-btn" data-action-group="${index}" aria-pressed="${fdmActionGroup === index}">${group.title}</button>`).join('')}</nav>
        <div class="fdm-action-groups">${fdmActionGroups.map((group, index) => `<section class="fdm-action-group${fdmActionGroup === index ? ' current' : ''}">
          <h3><span>${group.icon}</span>${group.title}</h3>
          <div class="fdm-action-grid">${group.actions.map(([id, title]) => fdmActionButton(id, title, disabledFor(id) || fdmSubstitution)).join('')}</div>
        </section>`).join('')}</div>
        ${fdmPlayerId && match.liveStarted ? `<p class="fdm-player-time">Temps de jeu <strong data-player-clock>${fdmClockText(progress.totals.get(fdmPlayerId) || 0)}</strong></p>` : ''}
      </section>
      <section class="fdm-panel fdm-log">
        <header><h2>Dernières actions</h2></header>
        <button class="fdm-btn undo" data-control="undo" ${ended || fdmPending || !match.liveUndo?.length ? 'disabled' : ''}>↶ Annuler / Erreur</button>
        ${fdmHistory(match, team.clubId)}
      </section>
    </main>
    ${fdmSheet ? fdmSheetDialog(match) : ''}`;
  fdmFitRoster();
}

function fdmNotify(text, error = false) {
  clearTimeout(fdmToastTimer);
  fdmStatus.textContent = text;
  fdmStatus.classList.toggle('error', error);
  fdmStatus.hidden = false;
  fdmToastTimer = setTimeout(() => { fdmStatus.hidden = true; }, error ? 4500 : 1500);
}

async function fdmSend(command, success) {
  if (fdmPending || !fdmMatchId) return false;
  fdmPending = true;
  fdmRender();
  try {
    fdmData.matches = await window.stadium.liveMatch(fdmMatchId, fdmTeamId, command);
    if (success) fdmNotify(success);
    return true;
  } catch (error) {
    fdmNotify(error.message?.split('Error: ').at(-1) || 'Enregistrement impossible.', true);
    return false;
  } finally { fdmPending = false; }
}

fdmContent.addEventListener('change', event => {
  const input = event.target;
  if (input.dataset.pick === 'half-minutes' && fdmSheet) {
    fdmSheet.halfMinutes = Number(input.value);
    return;
  }
  if (input.dataset.pick === 'team') { fdmTeamId = input.value; fdmMatchId = ''; }
  else if (input.dataset.pick === 'match') fdmMatchId = input.value;
  else return;
  fdmRosterPage = 0;
  fdmPlayerId = ''; fdmSheet = null; fdmSubstitution = false;
  fdmRender();
});

fdmContent.addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (!button || fdmPending) return;
  const match = fdmCurrent();
  const team = fdmTeam();
  if (!match || !team) return;
  const { control, action, player, incoming, sheetPlayer } = button.dataset;
  if (button.dataset.pageStep) {
    fdmRosterPage += Number(button.dataset.pageStep);
    fdmFitRoster();
    return;
  }
  if (button.dataset.view) fdmView = button.dataset.view;
  else if (button.dataset.actionGroup) fdmActionGroup = Number(button.dataset.actionGroup);
  else if (player) { fdmPlayerId = player; fdmView = 'actions'; }
  else if (sheetPlayer && fdmSheet) fdmSheet.players.set(sheetPlayer, ((fdmSheet.players.get(sheetPlayer) || 0) + 1) % 3);
  else if (control === 'sheet') {
    const lineup = fdmLineup(match);
    fdmSheet = { players: new Map([...lineup.starters.map(id => [id, 1]), ...lineup.bench.map(id => [id, 2])]),
      halfMinutes: liveClockFor(match).halfMinutes };
  } else if (control === 'save-sheet' && fdmSheet) {
    const ids = status => [...fdmSheet.players].filter(([, value]) => value === status).map(([id]) => id);
    if (await fdmSend({ type: 'lineup', starters: ids(1), bench: ids(2), halfMinutes: fdmSheet.halfMinutes }, 'Feuille enregistrée')) fdmSheet = null;
  } else if (control === 'close') { fdmSheet = null; }
  else if (control === 'clock-reset') await fdmSend({ type: 'clock-reset' }, 'Chronomètre remis à zéro');
  else if (control === 'clock-set') {
    const currentSeconds = liveDisplaySeconds(liveClockFor(match));
    const value = window.prompt('Temps écoulé souhaité (en secondes) :', String(currentSeconds));
    if (value !== null && /^\d+$/.test(value.trim())) await fdmSend({ type: 'clock-set', seconds: Number(value) }, 'Temps du chronomètre réglé');
  }
  else if (['clock', 'half', 'stop'].includes(control)) await fdmSend({ type: control });
  else if (control === 'undo') await fdmSend({ type: 'undo', id: match.liveUndo?.at(-1)?.event.id }, 'Dernière saisie annulée');
  else if (control === 'cancel-substitution') fdmSubstitution = false;
  else if (action === 'substitution') { fdmSubstitution = true; fdmRosterPage = 0; fdmView = 'players'; }
  else if (incoming && fdmSubstitution) {
    if (await fdmSend({ type: 'action', eventType: 'substitution', playerId: incoming, relatedPlayerId: fdmPlayerId }, 'Remplacement enregistré')) {
      fdmPlayerId = incoming;
      fdmSubstitution = false;
      fdmView = 'actions';
    }
  } else if (action) {
    await fdmSend({ type: 'action', eventType: action === 'opponentGoal' ? 'goal' : action,
      opponent: action === 'opponentGoal', playerId: fdmPlayerId }, 'Action enregistrée');
  } else return;
  fdmRender();
});

window.addEventListener('resize', fdmFitRoster);

window.stadium.onDataChanged(({ collection, records }) => {
  if (!fdmData) return;
  fdmData[collection] = records;
  fdmRender();
});

window.stadium.snapshot().then(data => { fdmData = data; fdmRender(); }).catch(error => {
  fdmContent.textContent = 'Impossible de charger les rencontres.';
  fdmNotify(error.message, true);
});

setInterval(() => {
  const match = fdmData && fdmCurrent();
  if (!match || !fdmTeam()) return;
  const clock = liveClockFor(match);
  if (clock.startedAt === null) return;
  const clockNode = fdmContent.querySelector('[data-clock-value]');
  if (clockNode) clockNode.textContent = fdmClockText(liveDisplaySeconds(clock));
  const playerClock = fdmContent.querySelector('[data-player-clock]');
  if (playerClock) playerClock.textContent = fdmClockText(liveLineupProgress(match, fdmTeam().clubId).totals.get(fdmPlayerId) || 0);
}, 250);
