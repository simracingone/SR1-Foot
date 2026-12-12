const fdmEmbedded = !document.getElementById('fdm-content');
const fdmContent = document.getElementById('fdm-content') || document.createElement('div');
const fdmStatus = document.getElementById('fdm-status') || document.createElement('div');
fdmContent.id = 'fdm-content';fdmStatus.id = 'fdm-status';fdmStatus.hidden = true;
fdmStatus.setAttribute('role','status');fdmStatus.setAttribute('aria-live','polite');
let fdmMainContext = null;
if (fdmEmbedded) window.sr1Fdm = {
  mount({ container, data, teamId, matchId, onMatches, onMatch }) {
    const changed = fdmTeamId !== teamId || fdmMatchId !== matchId;
    fdmMainContext = { onMatches, onMatch };
    fdmData = { ...data, settings: [data.settings] };
    fdmTeamId = teamId;fdmMatchId = matchId;
    if (changed) { fdmPlayerId='';fdmSheet=null;fdmEditingEvent=null;fdmAssistGoal=null;fdmPendingAction='';fdmSubstitution=false;fdmTimelineSelection=null;fdmView='actions'; }
    container.append(fdmContent,fdmStatus);fdmRender();
  }
};
let fdmData, fdmTeamId = '', fdmMatchId = '', fdmPlayerId = '', fdmPending = false;
let fdmSheet = null, fdmEditingEvent = null, fdmAssistGoal = null, fdmPendingAction = '', fdmTimelineSelection = null, fdmTimelineDragging = false, fdmTimelinePointerId = null, fdmSubstitution = false, fdmToastTimer;
let fdmRosterPage = 0, fdmActionGroup = 0, fdmView = 'actions';

function fdmFitRoster() {
  const grid = fdmContent.querySelector('.fdm-lineup .fdm-roster');
  if (!grid) return;
  [...grid.children].forEach(card => { card.hidden = false; });
  const pager = fdmContent.querySelector('.fdm-roster-pages');
  if (pager) pager.remove();
}

const fdmEsc = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
async function fdmPromptTime(title, initial) {
  if (!fdmEmbedded) return window.prompt(title, initial);
  return new Promise(resolve => {
    const overlay=document.createElement('div');overlay.className='fdm-overlay';
    overlay.innerHTML=`<section class="fdm-dialog fdm-time-dialog" role="dialog" aria-modal="true" aria-labelledby="fdm-time-title"><header><h2 id="fdm-time-title">${fdmEsc(title)}</h2></header><label class="fdm-edit-field">Minute du match<input data-time-entry inputmode="text" value="${fdmEsc(initial)}" placeholder="45 ou 45+2"><small>Exemple : 45+2 pour le temps additionnel.</small></label><p class="fdm-time-error" role="alert" hidden>Indique une minute valide, par exemple 45+2.</p><footer><button type="button" class="fdm-btn" data-time-cancel>Annuler</button><button type="button" class="fdm-btn primary" data-time-confirm>Valider</button></footer></section>`;
    const previous=document.activeElement,field=overlay.querySelector('input');
    const close=value=>{overlay.remove();if(previous?.isConnected)previous.focus();resolve(value);};
    const confirm=()=>{const value=field.value.trim();if(!fdmParseMatchTime(value)){overlay.querySelector('.fdm-time-error').hidden=false;field.focus();return;}close(value);};
    overlay.addEventListener('click',event=>{event.stopPropagation();if(event.target.closest('[data-time-cancel]'))close(null);else if(event.target.closest('[data-time-confirm]'))confirm();});
    overlay.addEventListener('keydown',event=>{
      if(event.key==='Escape'){event.preventDefault();close(null);}
      if(event.key==='Enter'){event.preventDefault();confirm();}
      if(event.key==='Tab'){const controls=[...overlay.querySelectorAll('input,button')];const first=controls[0],last=controls.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}
    });
    fdmContent.parentElement.append(overlay);field.focus();field.select();
  });
}

function fdmParseMatchTime(value) {
  const match = String(value ?? '').trim().match(/^(\d+)(?:\+(\d+))?$/);
  if (!match) return null;
  return { minute: Number(match[1]), added: Number(match[2] || 0) };
}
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
  return `${date} · ${fdmClub(match.homeClubId)} – ${fdmClub(match.awayClubId)}${match.forfeitSide ? ' · ' + matchForfeitLabel(match) : match.status === 'played' ? ' · Terminé' : ''}`;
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
  const injured = fdmEmbedded && factsPlayerInjured(player), info = positionInfo(primaryPosition(player));
  return `<button type="button" class="fdm-player fdm-role-${roleClass}" data-${actor}="${fdmEsc(id)}" aria-pressed="${selected}" ${disabled ? 'disabled' : ''}>
    ${fdmPhoto(player)}${injured ? '<i class="fdm-injury-mark" title="Blessé actuellement · les matchs précédents restent accessibles" aria-label="Blessé actuellement">'+factsActionIcon('injury')+'</i>' : ''}<span><strong>${fdmEsc(fdmName(player))}</strong><small>${fdmEmbedded ? `<i aria-hidden="true">${info?.icon || '◉'}</i> ` : ''}${fdmEsc(primaryPosition(player) || '—')}${tag ? ` · ${tag}` : ''}</small></span></button>`;
}

function fdmRosterGroups(ids, options = {}) {
  if (!ids.length) return '';
  return `<div class="fdm-roster">${ids.map(id => {
    const tileOptions = { ...options, disabled: typeof options.disabled === 'function' ? options.disabled(id) : options.disabled, selected: options.selected?.(id), tag: options.tag?.(id) };
    return fdmPlayerTile(id, tileOptions);
  }).join('')}</div>`;
}

function fdmActionButton(id, title, disabled) {
  const action = matchEventTypes[id] || (id === 'assist' ? { icon: '✦', group: 'possession' } : { icon: '⚽', group: 'opponent' });
  const tone = ['yellow', 'red', 'white'].includes(id) ? id : action.group;
  const iconFiles = {
    goal: 'but', assist: 'passe-decisive', shotOnTarget: 'tir-cadre',
    recovery: 'recuperation', turnover: 'perte-balle', save: 'arret-gardien',
    injury: 'blessure', foul: 'faute', yellow: 'carton-jaune', red: 'carton-rouge',
    white: 'carton-blanc', opponentGoal: 'but-adverse', substitution: 'remplacement',
    playerEnter: 'entree', playerExit: 'sortie'
  };
  const file = iconFiles[id];
  const icon = file
    ? `<img class="fdm-action-icon" src="../image/icone%20tablette/actions/${file}.png" alt="" aria-hidden="true">`
    : action.icon;
  return `<button class="fdm-action ${tone}" type="button" title="${fdmEsc(title)}" aria-label="${fdmEsc(title)}" data-action="${id}" ${disabled ? 'disabled' : ''}><b aria-hidden="true">${icon}</b><span>${title}</span></button>`;
}

function fdmHistory(match, clubId) {
  const history = matchTimeline(match, clubId).map((event, index) => ({ event, index })).sort((a, b) => {
    const timeA = Number(a.event.minute || 0) * 60 + Number(a.event.added || 0) * 60;
    const timeB = Number(b.event.minute || 0) * 60 + Number(b.event.added || 0) * 60;
    return timeA - timeB || a.index - b.index;
  }).map(item => item.event);
  if (!history.length) return '<p class="fdm-empty">Les actions apparaîtront ici.</p>';
  return `<ol class="fdm-history">${history.map(event => {
    const type = matchEventTypes[event.type];
    if (!type) return '';
    const player = event.playerId ? fdmName(fdmPlayer(event.playerId)) : event.playerName || (event.clubId && event.clubId !== clubId ? fdmClub(event.clubId) : '');
    const related = event.relatedPlayerId ? fdmName(fdmPlayer(event.relatedPlayerId)) : event.relatedPlayerName;
    const minute = event.minute == null ? '—' : `${event.minute}${event.added ? `+${event.added}` : ''}′`;
    return `<li class="fdm-event-${fdmEsc(event.type)}"><span class="fdm-event-time">${fdmEsc(minute)}</span><b aria-hidden="true">${type.icon}</b><span>
      <strong>${type.name}${event.type === 'goal' && related ? ' + passe' : ''}</strong>
      <small>${fdmEsc([player, related && (type.mode === 'substitution' ? `sortie ${related}` : related)].filter(Boolean).join(' · '))}</small>
    </span><button class="fdm-history-edit" data-control="edit-event" data-event-id="${fdmEsc(event.id)}" title="Modifier l’action">✎</button></li>`;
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

function fdmEditEventDialog(match, clubId) {
  const event = fdmEditingEvent || { type: 'goal', minute: 0, playerId: '', clubId };
  const opponentClubId = match.homeClubId === clubId ? match.awayClubId : match.homeClubId;
  const actions = [...new Map(fdmActionGroups.flatMap(group => group.actions).map(([id, title]) => [id, title]))];
  const players = fdmRoster(match).map(player => `<option value="${fdmEsc(player.id)}" ${event.playerId === player.id ? 'selected' : ''}>${fdmEsc(fdmName(player))}</option>`).join('');
  const opponentSelected = !event.playerId && event.clubId === opponentClubId;
  return `<div class="fdm-overlay"><section class="fdm-dialog fdm-edit-dialog" role="dialog" aria-modal="true" aria-labelledby="fdm-edit-title">
    <header><div><small class="fdm-dialog-kicker">Chronologie du match</small><h2 id="fdm-edit-title">${event.id ? 'Modifier l’action' : 'Ajouter une action'}</h2></div><button class="fdm-btn" data-control="close-edit" aria-label="Fermer">×</button></header>
    <div class="fdm-edit-summary"><span class="fdm-edit-summary-icon">✎</span><div><strong>${event.id ? 'Correction libre' : 'Nouvel événement'}</strong><small>Tu peux modifier le moment même si le match est terminé.</small></div></div>
    <div class="fdm-edit-grid"><label class="fdm-edit-field fdm-time-field"><span>Moment de l’action</span><div class="fdm-time-inputs"><input data-edit-field="minute" type="number" min="0" max="200" value="${fdmEsc(event.minute ?? 0)}" aria-label="Minute"><b>+</b><input data-edit-field="added" type="number" min="0" max="30" value="${fdmEsc(event.added ?? 0)}" aria-label="Temps additionnel"></div><small>Minute + temps additionnel</small></label>
      <label class="fdm-edit-field"><span>Action</span><select data-edit-field="type">${actions.map(([id, title]) => `<option value="${fdmEsc(id)}" ${event.type === id ? 'selected' : ''}>${fdmEsc(title)}</option>`).join('')}</select></label>
      <label class="fdm-edit-field full"><span>Joueur concerné</span><select data-edit-field="player"><option value="__none__" ${!event.playerId && !opponentSelected ? 'selected' : ''}>Choisir un joueur</option><option value="__opponent__" ${opponentSelected ? 'selected' : ''}>Adversaire</option>${players}</select></label></div>
    <footer>${event.id ? '<button class="fdm-btn undo" data-control="delete-event">Supprimer</button>' : '<span></span>'}<button class="fdm-btn" data-control="close-edit">Annuler</button><button class="fdm-btn primary" data-control="save-edit">${event.id ? 'Enregistrer' : 'Ajouter à la chronologie'}</button></footer>
  </section></div>`;
}

function fdmAssistDialog(match, clubId) {
  if (!fdmAssistGoal) return '';
  const players = fdmRoster(match).filter(player => player.id !== fdmAssistGoal.playerId)
    .map(player => `<option value="${fdmEsc(player.id)}">${fdmEsc(fdmName(player))}</option>`).join('');
  return `<div class="fdm-overlay"><section class="fdm-dialog fdm-assist-dialog" role="dialog" aria-modal="true" aria-labelledby="fdm-assist-title">
    <header><h2 id="fdm-assist-title">Passe décisive ?</h2><button class="fdm-btn" data-control="close-assist">Fermer</button></header>
    <p>Qui a fait la passe pour le but de <strong>${fdmEsc(fdmName(fdmPlayer(fdmAssistGoal.playerId)))}</strong> à la ${fdmAssistGoal.minute}′ ?</p>
    <label>Passeur<select data-assist-player><option value="">Choisir le passeur</option>${players}</select></label>
    <footer><button class="fdm-btn" data-control="skip-assist">Pas de passe décisive</button><button class="fdm-btn primary" data-control="save-assist">Valider la passe</button></footer>
  </section></div>`;
}

function fdmTimelineBand(match, clubId, clock) {
  const baseMinutes = Math.max(1, clock.halfMinutes * 2);
  const maxMinutes = baseMinutes + 15;
  const selected = fdmTimelineSelection || { minute: Math.floor(liveDisplaySeconds(clock) / 60), added: 0 };
  const marks = Array.from({ length: Math.floor(baseMinutes / 15) + 1 }, (_, index) => index * 15).filter(minute => minute <= baseMinutes);
  if (!marks.includes(baseMinutes)) marks.push(baseMinutes);
  const events = matchTimeline(match, clubId).map(event => {
    const minute = Math.max(0, Number(event.minute || 0) + Number(event.added || 0));
    const type = matchEventTypes[event.type];
    return type ? `<button type="button" class="fdm-timeline-event fdm-event-${fdmEsc(event.type)}" style="left:${Math.min(100, minute / maxMinutes * 100)}%" data-timeline-event-minute="${minute}" title="${fdmEsc(`${event.minute || 0}${event.added ? `+${event.added}` : ''}′ · ${type.name}`)}"><span>${fdmEsc(type.icon)}</span></button>` : '';
  }).join('');
  return `<div class="fdm-timeline-band" data-timeline-band data-timeline-max="${maxMinutes}" tabindex="0" aria-label="Frise chronologique du match">
    <div class="fdm-timeline-band-head"><strong>Chronologie du match</strong><output data-timeline-band-value>${selected.minute}${selected.added ? `+${selected.added}` : ''}′</output><small>Cliquez sur la frise pour choisir le moment de l’action</small></div>
    <div class="fdm-timeline-track"><div class="fdm-timeline-progress" style="width:${Math.min(100, (selected.minute + selected.added) / maxMinutes * 100)}%"></div>${events}</div>
    <div class="fdm-timeline-scale">${marks.map(minute => `<span class="fdm-timeline-scale-mark major">${minute}′</span>`).join('')}<span class="fdm-timeline-scale-mark added">${baseMinutes}′+</span></div>
  </div>`;
}

function fdmUpdateTimelineFromX(band, clientX) {
  const track = band?.querySelector('.fdm-timeline-track');
  if (!track) return;
  const rect = track.getBoundingClientRect();
  const maxMinutes = Number(band.dataset.timelineMax || 90);
  const minute = Math.max(0, Math.min(maxMinutes, Math.round(((clientX - rect.left) / rect.width) * maxMinutes)));
  fdmTimelineSelection = { minute, added: 0 };
  const percent = Math.min(100, minute / maxMinutes * 100);
  const handle = band.querySelector('[data-timeline-handle]');
  const progress = band.querySelector('.fdm-timeline-progress');
  const output = band.querySelector('[data-timeline-band-value]');
  const minuteInput = fdmContent.querySelector('[data-clock-minute]');
  const addedInput = fdmContent.querySelector('[data-clock-added]');
  if (handle) { handle.style.left = `${percent}%`; handle.setAttribute('aria-valuenow', String(minute)); }
  if (progress) progress.style.width = `${percent}%`;
  if (output) output.textContent = `${minute}′`;
  if (minuteInput) minuteInput.value = String(minute);
  if (addedInput) addedInput.value = '0';
  const timeOutput = fdmContent.querySelector('[data-clock-timeline-value]');
  if (timeOutput) timeOutput.textContent = `${minute}′`;
}

function fdmRender() {
  if (!fdmData || !fdmContent.isConnected) return;
  const teams = fdmData.teams;
  if (!fdmTeam()) fdmTeamId = teams.find(team => team.id === fdmData.settings[0]?.activeTeamId)?.id || teams[0]?.id || '';
  const team = fdmTeam();
  const matches = fdmMatches(team);
  if (!matches.some(item => item.id === fdmMatchId)) {
    fdmMatchId = matches[0]?.id || '';
    fdmPlayerId = ''; fdmSheet = null; fdmSubstitution = false; fdmRosterPage = 0;
  }
  const match = fdmCurrent();
  const matchPicker = `<label${fdmEmbedded ? ' class="fdm-board-match"' : ''}><span>Rencontre</span><select data-pick="match" aria-label="Choisir une rencontre" ${fdmPending || !matches.length ? 'disabled' : ''}>${matches.map(item => fdmOption(item.id, fdmFixtureLabel(item), fdmMatchId)).join('')}</select></label>`;
  const picker = fdmEmbedded ? '' : `<header class="fdm-top"><div class="fdm-brand"><strong>SR1 Foot</strong><span>Tablette mode</span></div>
    <label>Équipe<select data-pick="team" ${fdmPending || !teams.length ? 'disabled' : ''}>${teams.map(item => fdmOption(item.id, item.name, fdmTeamId)).join('')}</select></label>
    ${!fdmEmbedded || !match ? matchPicker : ''}${fdmEmbedded ? factsViewTabs() : ''}</header>`;
  if (!match || !team) {
    fdmContent.innerHTML = `${picker}<main class="fdm-empty">Crée une rencontre dans SR1 Foot pour l’ouvrir ici.</main>`;
    return;
  }
  if (match.forfeitSide) {
    fdmContent.innerHTML = `${picker}<main class="fdm-empty">${fdmEmbedded ? factsViewTabs() + matchPicker : ''}${matchForfeitLabel(match)}</main>`;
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
  const blocked = fdmPending || (!match.liveStarted && !ended);
  const requiresPitch = ['goal', 'assist', 'shotOnTarget', 'save', 'recovery', 'turnover', 'foul'];
  const disabledFor = id => Boolean(blocked ||
    (fdmPlayerId && requiresPitch.includes(id) && !onPitch) || (id === 'assist' && (!recentGoal || recentGoal.relatedPlayerId || recentGoal.playerId === fdmPlayerId)) ||
    (fdmPlayerId && id === 'substitution' && (!onPitch || !secondary.length)) || (fdmPlayerId && id === 'playerEnter' && onPitch) || (fdmPlayerId && id === 'playerExit' && !onPitch));
  const clockLabel = clock.startedAt !== null ? 'Pause' : clock.phase === 'break' ? 'Reprendre en 2e mi-temps' : match.liveStarted ? 'Reprendre' : 'Démarrer';
  const season = fdmData.seasons.find(item => item.id === match.seasonId)?.name;
  const isLocked = match.liveStarted || ended || fdmPending;

  const clockFinished = ended || stopped;
  const clockMarkup = `<div class="fdm-clock${clockFinished ? ' is-finished' : ''}"><span data-clock-value>${clockFinished ? '90:00' : fdmClockText(liveDisplaySeconds(clock))}</span><small>${clockFinished ? 'Terminé' : clock.phase === 'break' ? 'Mi-temps' : clock.phase === 'second' ? '2e mi-temps' : '1re mi-temps'}</small></div>`;
  const clockControls = `<div class="fdm-clock-actions">
        <button class="fdm-btn primary" data-control="clock" aria-label="${fdmEsc(clockLabel)}" ${ended || stopped || fdmPending || !lineup.starters.length ? 'disabled' : ''}><b class="fdm-control-symbol">▶</b>${clockLabel}</button>
        <button class="fdm-btn" data-control="half" aria-label="Mi-temps" ${blocked || clock.phase !== 'first' ? 'disabled' : ''}><b class="fdm-control-symbol">◐</b>Mi-temps</button>
        <button class="fdm-btn" data-control="stop" aria-label="Fin du chronomètre" ${blocked ? 'disabled' : ''}><b class="fdm-control-symbol">■</b>Fin du chrono</button>
        <button class="fdm-btn" data-control="clock-reset" aria-label="Repartir à zéro" ${fdmPending ? 'disabled' : ''}><b class="fdm-control-symbol">↺</b>Repartir à 0</button>
        <button class="fdm-btn" data-control="clock-set" aria-label="Modifier le temps" ${fdmPending ? 'disabled' : ''}><b class="fdm-control-symbol">⏱</b>Modifier le temps</button>
      </div>`;
  const matchHeader = fdmEmbedded ? `<div class="fdm-match-header">
    <section class="fdm-meeting-panel" aria-label="Rencontre et score">
      <div class="fdm-meeting-meta"><span>RENCONTRE</span><span>${fdmEsc(match.competition||'Match')} · ${fdmEsc(date(match.date))}${match.time ? ` · ${fdmEsc(match.time)}` : ''}</span></div>
      <div class="fdm-match-teams">
        <div class="fdm-club home">${logo(fdmData.clubs.find(item=>item.id===match.homeClubId),'fdm-club-logo')}<div><strong>${fdmEsc(fdmClub(match.homeClubId))}</strong><small>Domicile</small></div></div>
        <div class="fdm-score">${score.home} <span>–</span> ${score.away}</div>
        <div class="fdm-club away">${logo(fdmData.clubs.find(item=>item.id===match.awayClubId),'fdm-club-logo')}<div><strong>${fdmEsc(fdmClub(match.awayClubId))}</strong><small>Visiteur</small></div></div>
      </div>
    </section>
    <section class="fdm-timing-panel" aria-label="Chronomètre et commandes du match"><span class="fdm-timing-title">SUIVI DU MATCH</span><div class="fdm-timing-body">${clockMarkup}${clockControls}</div></section>
  </div>${fdmTimelineBand(match, team.clubId, clock)}` : `<section class="fdm-board" aria-label="Score et chronomètre">
      <div class="fdm-club"><strong>${fdmEsc(fdmClub(match.homeClubId))}</strong><small>Domicile</small></div>
      <div class="fdm-score">${score.home} <span>–</span> ${score.away}</div>
      <div class="fdm-club"><strong>${fdmEsc(fdmClub(match.awayClubId))}</strong><small>Visiteur</small></div>
      ${clockMarkup}
      ${fdmTimelineBand(match, team.clubId, clock)}
      ${clockControls}
    </section>`;
  fdmContent.innerHTML = `${picker}
    ${matchHeader}
    <nav class="fdm-views" aria-label="Panneaux">${[['players', 'Joueurs'], ['actions', 'Actions'], ['log', 'Journal']].map(([view, title]) =>
      `<button class="fdm-btn" data-view="${view}" aria-pressed="${fdmView === view}">${title}</button>`).join('')}</nav>
    <main class="fdm-layout" data-view="${fdmView}">
      <section class="fdm-panel fdm-lineup">
        <header><h2>${fdmEmbedded ? factsActionIcon('tackleWon') : '<img class="fdm-heading-deco" src="../image/icone%20tablette/decorations/terrain.png" alt="">'}Joueurs</h2><button class="fdm-btn" data-control="sheet" ${isLocked ? 'disabled' : ''}>Feuille de match</button></header>
        ${season ? `<small class="fdm-season">${fdmEsc(season)}</small>` : ''}
        ${participants.length ? `
          ${fdmSubstitution ? '<h3>Choisis le joueur entrant</h3>' : ''}
          ${fdmRosterGroups(fdmSubstitution ? secondary : [...primary, ...secondary], {
            selected: id => id === fdmPlayerId, actor: fdmSubstitution ? 'incoming' : 'player',
            disabled: fdmPending, tag: id => secondary.includes(id) ? 'Banc' : ''
          }) || '<p class="fdm-empty">Aucun joueur sur le banc.</p>'}
          `
          : '<p class="fdm-empty">Sélectionne les titulaires et les remplaçants dans la feuille de match.</p>'}
      </section>
      <section class="fdm-panel fdm-actions">
        <header><h2>${fdmEmbedded ? factsActionIcon('goal') : '<img class="fdm-heading-deco" src="../image/icone%20tablette/decorations/mouvement.png" alt="">'}Actions</h2><span>${ended || stopped ? 'Match terminé' : !match.liveStarted ? 'Démarre le chrono' : fdmPlayerId ? fdmEsc(fdmName(fdmPlayer(fdmPlayerId))) : 'Choisis un joueur'}</span></header>
        ${fdmSubstitution ? '<button class="fdm-btn" data-control="cancel-substitution">Annuler le remplacement</button>' : ''}
        <div class="fdm-action-grid fdm-action-grid-all">${fdmActionGroups.flatMap(group => group.actions.map(([id, title]) => fdmActionButton(id, title, disabledFor(id) || fdmSubstitution))).join('')}</div>
        ${fdmPlayerId && match.liveStarted ? `<p class="fdm-player-time">Temps de jeu <strong data-player-clock>${fdmClockText(progress.totals.get(fdmPlayerId) || 0)}</strong></p>` : ''}
      </section>
      <section class="fdm-panel fdm-log">
        <header><h2>${fdmEmbedded ? factsActionIcon('substitution') : '<img class="fdm-heading-deco" src="../image/icone%20tablette/decorations/chronometre.png" alt="">'}Chronologie</h2><button class="fdm-btn primary" data-control="add-event" ${fdmPending ? 'disabled' : ''}>＋ Ajouter une action</button></header>
        <button class="fdm-btn undo" data-control="undo" ${fdmPending || !match.liveUndo?.length ? 'disabled' : ''}>↶ Annuler / Erreur</button>
        ${fdmHistory(match, team.clubId)}
      </section>
    </main>
    ${fdmSheet ? fdmSheetDialog(match) : ''}${fdmEditingEvent ? fdmEditEventDialog(match, team.clubId) : ''}${fdmAssistGoal ? fdmAssistDialog(match, team.clubId) : ''}`;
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
    fdmMainContext?.onMatches(fdmData.matches);
    if (success) fdmNotify(success);
    return true;
  } catch (error) {
    fdmNotify(error.message?.split('Error: ').at(-1) || 'Enregistrement impossible.', true);
    return false;
  } finally { fdmPending = false; }
}

fdmContent.addEventListener('change', event => {
  const input = event.target;
  if (input.dataset.clockMinute !== undefined || input.dataset.clockAdded !== undefined) {
    const minute = Number(fdmContent.querySelector('[data-clock-minute]')?.value || 0);
    const added = Number(fdmContent.querySelector('[data-clock-added]')?.value || 0);
    fdmTimelineSelection = { minute: Math.max(0, Math.floor(minute)), added: Math.max(0, Math.floor(added)) };
    const output = fdmContent.querySelector('[data-clock-timeline-value]');
    if (output) output.textContent = `${Math.max(0, Math.floor(minute))}${added > 0 ? `+${Math.floor(added)}` : ''}′`;
    return;
  }
  if (input.dataset.pick === 'half-minutes' && fdmSheet) {
    fdmSheet.halfMinutes = Number(input.value);
    return;
  }
  if (input.dataset.pick === 'team') { fdmTeamId = input.value; fdmMatchId = ''; }
  else if (input.dataset.pick === 'match') { fdmMatchId = input.value;fdmMainContext?.onMatch(fdmMatchId); }
  else return;
  fdmRosterPage = 0;
  fdmPlayerId = ''; fdmSheet = null; fdmSubstitution = false; fdmTimelineSelection = null;
  fdmRender();
});

fdmContent.addEventListener('pointerdown', event => {
  const track = event.target.closest('.fdm-timeline-track');
  if (!track) return;
  fdmTimelineDragging = true;
  fdmTimelinePointerId = event.pointerId;
  track.setPointerCapture?.(event.pointerId);
  fdmUpdateTimelineFromX(track.closest('[data-timeline-band]'), event.clientX);
  event.preventDefault();
});
window.addEventListener('pointermove', event => {
  if (!fdmTimelineDragging || event.pointerId !== fdmTimelinePointerId) return;
  const band = fdmContent.querySelector('[data-timeline-band]');
  fdmUpdateTimelineFromX(band, event.clientX);
  event.preventDefault();
});
window.addEventListener('pointerup', event => {
  if (event.pointerId === fdmTimelinePointerId) { fdmTimelineDragging = false; fdmTimelinePointerId = null; }
});
window.addEventListener('pointercancel', event => {
  if (event.pointerId === fdmTimelinePointerId) { fdmTimelineDragging = false; fdmTimelinePointerId = null; }
});
fdmContent.addEventListener('contextmenu', event => {
  if (event.target.closest('.fdm-timeline-band')) event.preventDefault();
});

fdmContent.addEventListener('click', async event => {
  const timelineEvent = event.target.closest('[data-timeline-event-minute]');
  if (timelineEvent) {
    fdmTimelineSelection = { minute: Number(timelineEvent.dataset.timelineEventMinute || 0), added: 0 };
    fdmRender();
    return;
  }
  const timelineBand = event.target.closest('[data-timeline-band]');
  if (timelineBand && !event.target.closest('button')) {
    const rect = timelineBand.querySelector('.fdm-timeline-track').getBoundingClientRect();
    const maxMinutes = Number(timelineBand.dataset.timelineMax || 90);
    const minute = Math.max(0, Math.min(maxMinutes, Math.round(((event.clientX - rect.left) / rect.width) * maxMinutes)));
    fdmTimelineSelection = { minute, added: 0 };
    fdmRender();
    return;
  }
  const button = event.target.closest('button');
  if (!button || fdmPending || button.dataset.factsView) return;
  const match = fdmCurrent();
  const team = fdmTeam();
  if (!match || !team) return;
  const ended = match.status === 'played';
  const stopped = liveClockFor(match).phase === 'ended';
  const { control, action, player, incoming, sheetPlayer } = button.dataset;
  if (button.dataset.pageStep) {
    fdmRosterPage += Number(button.dataset.pageStep);
    fdmFitRoster();
    return;
  }
  if (button.dataset.view) fdmView = button.dataset.view;
  else if (button.dataset.actionGroup) fdmActionGroup = Number(button.dataset.actionGroup);
  else if (player) {
    fdmPlayerId = player; fdmView = 'actions';
    if (fdmPendingAction) {
      const selectedAction = fdmPendingAction;
      fdmPendingAction = '';
      let manualSeconds, manualMinute, manualAdded;
      if (fdmTimelineSelection) {
        manualMinute = fdmTimelineSelection.minute; manualAdded = fdmTimelineSelection.added; manualSeconds = (manualMinute + manualAdded) * 60;
      } else if (ended || stopped) {
        const value = await fdmPromptTime('Minute de l’action (ex. 45 ou 45+2) :', String(Math.floor(liveDisplaySeconds(liveClockFor(match)) / 60)));
        const parsed = fdmParseMatchTime(value);
        if (!parsed) { fdmRender(); return; }
        manualMinute = parsed.minute; manualAdded = parsed.added; manualSeconds = (parsed.minute + parsed.added) * 60;
      }
      const saved = await fdmSend({ type: 'action', eventType: selectedAction, playerId: player, manualMinute, manualAdded, manualSeconds }, 'Action enregistrée');
      if (saved && selectedAction === 'goal') fdmAssistGoal = matchTimeline(fdmCurrent(), team.clubId).filter(item => item.type === 'goal' && item.clubId === team.clubId).at(-1) || null;
    }
  }
  else if (sheetPlayer && fdmSheet) fdmSheet.players.set(sheetPlayer, ((fdmSheet.players.get(sheetPlayer) || 0) + 1) % 3);
  else if (control === 'sheet') {
    const lineup = fdmLineup(match);
    fdmSheet = { players: new Map([...lineup.starters.map(id => [id, 1]), ...lineup.bench.map(id => [id, 2])]),
      halfMinutes: liveClockFor(match).halfMinutes };
  } else if (control === 'save-sheet' && fdmSheet) {
    const ids = status => [...fdmSheet.players].filter(([, value]) => value === status).map(([id]) => id);
    if (await fdmSend({ type: 'lineup', starters: ids(1), bench: ids(2), halfMinutes: fdmSheet.halfMinutes }, 'Feuille enregistrée')) fdmSheet = null;
  } else if (control === 'close') { fdmSheet = null; }
  else if (control === 'edit-event') {
    fdmEditingEvent = matchTimeline(match, team.clubId).find(item => item.id === button.dataset.eventId) || null;
  }
  else if (control === 'add-event') {
    const selected = fdmTimelineSelection || { minute: Math.floor(liveDisplaySeconds(liveClockFor(match)) / 60), added: 0 };
    fdmEditingEvent = { type: 'goal', minute: selected.minute, added: selected.added, playerId: '', playerName: '', clubId: team.clubId };
  }
  else if (control === 'close-edit') { fdmEditingEvent = null; }
  else if (control === 'close-assist' || control === 'skip-assist') { fdmAssistGoal = null; }
  else if (control === 'save-assist' && fdmAssistGoal) {
    const passer = button.closest('.fdm-assist-dialog')?.querySelector('[data-assist-player]')?.value;
    if (!passer) { fdmNotify('Choisis le passeur.', true); return; }
    if (await fdmSend({ type: 'action', eventType: 'assist', playerId: passer, manualSeconds: fdmAssistGoal.minute * 60 }, 'Passe décisive enregistrée')) fdmAssistGoal = null;
  }
  else if (control === 'save-edit' && fdmEditingEvent) {
    const root = button.closest('.fdm-edit-dialog');
    const minute = Number(root.querySelector('[data-edit-field="minute"]').value);
    const added = Number(root.querySelector('[data-edit-field="added"]').value || 0);
    const type = root.querySelector('[data-edit-field="type"]').value;
    const selected = root.querySelector('[data-edit-field="player"]').value;
    const opponentClubId = match.homeClubId === team.clubId ? match.awayClubId : match.homeClubId;
    if (selected === '__none__') { fdmNotify('Choisis un joueur ou Adversaire.', true); return; }
    const player = selected === '__opponent__' ? null : fdmPlayer(selected);
    const event = { ...fdmEditingEvent, type, minute, added, playerId: player?.id || '', playerName: player ? fdmName(player) : fdmClub(opponentClubId), clubId: player ? team.clubId : opponentClubId };
    const command = fdmEditingEvent.id
      ? { type: 'edit-event', id: fdmEditingEvent.id, event }
      : { type: 'action', eventType: type, opponent: selected === '__opponent__', playerId: player?.id || '', manualMinute: minute, manualAdded: added, manualSeconds: (minute + added) * 60 };
    if (await fdmSend(command, fdmEditingEvent.id ? 'Action corrigée' : 'Action ajoutée à la chronologie')) fdmEditingEvent = null;
  }
  else if (control === 'delete-event' && fdmEditingEvent) {
    if (window.confirm('Supprimer définitivement cette action ?') && await fdmSend({ type: 'delete-event', id: fdmEditingEvent.id }, 'Action supprimée')) fdmEditingEvent = null;
  }
  else if (control === 'clock-reset') await fdmSend({ type: 'clock-reset' }, 'Chronomètre remis à zéro');
  else if (control === 'clock-set') {
    const currentMinute = Math.floor(liveDisplaySeconds(liveClockFor(match)) / 60);
    const value = await fdmPromptTime('Temps du match (ex. 45 ou 45+2) :', String(currentMinute));
    const parsed = fdmParseMatchTime(value);
    if (parsed) await fdmSend({ type: 'clock-set', seconds: (parsed.minute + parsed.added) * 60 }, 'Temps du chronomètre modifié');
  }
  else if (control === 'apply-clock-timeline') {
    const minute = Number(fdmContent.querySelector('[data-clock-minute]')?.value);
    const added = Number(fdmContent.querySelector('[data-clock-added]')?.value || 0);
    if (Number.isInteger(minute) && minute >= 0 && Number.isInteger(added) && added >= 0) {
      fdmTimelineSelection = { minute, added };
      await fdmSend({ type: 'clock-set', seconds: (minute + added) * 60 }, 'Temps du match modifié');
    }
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
    if (!fdmPlayerId && action !== 'opponentGoal') {
      fdmPendingAction = action;
      fdmView = 'players';
      fdmNotify('Sélectionne le joueur concerné.', false);
      fdmRender();
      return;
    }
    let manualSeconds, manualMinute, manualAdded;
    if (fdmTimelineSelection) {
      manualMinute = fdmTimelineSelection.minute; manualAdded = fdmTimelineSelection.added; manualSeconds = (manualMinute + manualAdded) * 60;
    } else if (ended || stopped) {
      const value = await fdmPromptTime('Minute de l’action (ex. 56 ou 45+2) :', String(Math.floor(liveDisplaySeconds(liveClockFor(match)) / 60)));
      const parsed = fdmParseMatchTime(value);
      if (!parsed) return;
      manualMinute = parsed.minute; manualAdded = parsed.added; manualSeconds = (parsed.minute + parsed.added) * 60;
    }
    const saved = await fdmSend({ type: 'action', eventType: action === 'opponentGoal' ? 'goal' : action,
      opponent: action === 'opponentGoal', playerId: fdmPlayerId, manualMinute, manualAdded, manualSeconds }, 'Action enregistrée');
    if (saved && action === 'goal') fdmAssistGoal = matchTimeline(fdmCurrent(), team.clubId).filter(item => item.type === 'goal' && item.clubId === team.clubId).at(-1) || null;
  } else return;
  fdmRender();
});

window.addEventListener('resize', fdmFitRoster);

window.stadium.onDataChanged(({ collection, records }) => {
  if (!fdmData) return;
  fdmData[collection] = records;
  fdmRender();
});

if (!fdmEmbedded) window.stadium.snapshot().then(data => { fdmData = data; fdmRender(); }).catch(error => {
  fdmContent.textContent = 'Impossible de charger les rencontres.';
  fdmNotify(error.message, true);
});

setInterval(() => {
  if (!fdmContent.isConnected) return;
  const match = fdmData && fdmCurrent();
  if (!match || !fdmTeam()) return;
  const clock = liveClockFor(match);
  if (clock.startedAt === null) return;
  const clockNode = fdmContent.querySelector('[data-clock-value]');
  if (clockNode && match.status !== 'played') clockNode.textContent = fdmClockText(liveDisplaySeconds(clock));
  const timeline = fdmContent.querySelector('[data-clock-timeline]');
  const timelineValue = fdmContent.querySelector('[data-clock-timeline-value]');
  if (timeline && document.activeElement !== timeline) timeline.value = String(Math.floor(liveDisplaySeconds(clock) / 60));
  if (timelineValue && document.activeElement !== timeline) timelineValue.textContent = `${Math.floor(liveDisplaySeconds(clock) / 60)}′`;
  const playerClock = fdmContent.querySelector('[data-player-clock]');
  if (playerClock) playerClock.textContent = fdmClockText(liveLineupProgress(match, fdmTeam().clubId).totals.get(fdmPlayerId) || 0);
}, 250);
