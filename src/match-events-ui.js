let factsMatchId = '';
let factsView = 'live';
let factsEditingId = '';
let factsGroup = '';
let factsSummaryPlayerId = '';
let factsSaving = false;
let factsQuickDraft = {};
const factsQuickTypes = [
  'recovery', 'turnover', 'goal', 'shotOnTarget', 'keyPass', 'tackleWon', 'foul', 'substitution'
];

// Icônes vectorielles locales, dans la même famille que l’application Android.
function factsActionIcon(type) {
  const paths = {
    recovery:'<path d="M12 20V4m-6 6 6-6 6 6"/><path d="M4 20h16"/>',
    turnover:'<path d="M12 4v16m-6-6 6 6 6-6"/><path d="M4 4h16"/>',
    goal:'<circle cx="12" cy="12" r="9"/><path d="m12 7 4 3-1.5 5h-5L8 10l4-3Zm0-4v4M3 11l5-1m13 1-5-1M6.5 19l3-4m8 4-3-4"/>',
    shotOnTarget:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="m12 12 9-9m-4 0h4v4"/>',
    keyPass:'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z"/>',
    tackleWon:'<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/><path d="m8 12 3 3 5-6"/>',
    foul:'<path d="M5 22V3m0 1h13l-2 4 2 4H5"/>',
    substitution:'<path d="M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4"/>',
    injury:'<path d="M12 5v14M5 12h14"/><circle cx="12" cy="12" r="10"/>',
    save:'<path d="M5 8v7a7 7 0 0 0 14 0V6M5 8 3 6m2 2 2-2M9 10V4m4 7V3m4 8V4"/>',
    yellow:'<rect x="6" y="3" width="12" height="18" rx="2"/>',
    red:'<rect x="6" y="3" width="12" height="18" rx="2"/><path d="m9 9 6 6m0-6-6 6"/>',
    white:'<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M9 8h6"/>',
    assist:'<path d="M3 16h6l4-8h8m-4-4 4 4-4 4"/><path d="m5 5 1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3Z"/>',
    playerEnter:'<path d="M14 4h6v16h-6M3 12h13m-4-4 4 4-4 4"/>',
    playerExit:'<path d="M10 4H4v16h6m-2-8h13m-4-4 4 4-4 4"/>',
    check:'<path d="m5 12 4 4L19 6"/>',
    edit:'<path d="m4 16 12-12 4 4L8 20l-5 1 1-5ZM13 7l4 4"/>',
    remove:'<path d="m6 6 12 12M18 6 6 18"/>'
  };
  const group = matchEventTypes[type]?.group;
  const fallback = {attack:'goal',possession:'substitution',defense:'tackleWon',keeper:'tackleWon',duels:'keyPass',discipline:'foul',match:'substitution'}[group] || 'goal';
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[type] || paths[fallback]}</svg>`;
}

function factsPlayerInjured(player) {
  if (!player) return false;
  return player.availabilityByTeam?.[activeTeam()?.id]?.status === 'injured' ||
    Number(stats().get(player.id)?.injuries) > 0;
}

function factsMatches() {
  return fixtures().slice().sort((a, b) => {
    const today = new Date().toLocaleDateString('en-CA');
    const priority = match => match.liveStarted && match.status !== 'played' ? 0 : match.status !== 'played' && match.date >= today ? 1 : match.status !== 'played' ? 2 : 3;
    return priority(a) - priority(b) || (priority(a) === 1 ? 1 : -1) * (a.date || '').localeCompare(b.date || '');
  });
}

function factsSelectMatch(id) {
  factsMatchId = id;
  appChooseMatch(id);
  factsEditingId = '';
  factsGroup = '';
  factsSummaryPlayerId = '';
  factsQuickDraft = {};
}

function factsPlayerName(id, name) {
  const player = state.players.find(item => item.id === id);
  return player ? label(player) : name || (id ? 'Joueur retiré' : '');
}

function factsOptions(ids) {
  return [...new Set(ids.filter(Boolean))].map(id => [id, factsPlayerName(id)]);
}

function factsLineupIds(match) {
  const lineup = state.formations.find(item => item.matchId === match.id && item.teamId === activeTeam()?.id &&
    (item.seasonId || '') === activeSeasonId());
  return [...new Set([...(match.participantIds || []), ...Object.values(lineup?.assignments || {}),
    ...(lineup?.benchIds || []), ...(lineup?.participantIds || [])].filter(Boolean))];
}

function factsActorPicker(options, fieldName, title, selected, clearable) {
  return `<div class="facts-quick-player-field"><div class="facts-picker-heading"><strong>${esc(title)}</strong>
    <span>${options.length} joueur${options.length === 1 ? '' : 's'}</span>
    ${clearable ? `<button type="button" class="facts-player-clear" data-facts-player="" data-facts-actor="${fieldName}" aria-pressed="${!selected}">Aucun</button>` : ''}</div>
    <input type="hidden" name="${fieldName}" value="${esc(selected)}">
    <div class="facts-quick-players" role="group" aria-label="${esc(title)}">
      ${options.map(([id, name]) => {
        const player = state.players.find(item => item.id === id);
        const role = primaryPosition(player), info = positionInfo(role);
        const category = {Gardien:'gk','Défenseur':'def',Milieu:'mid',Attaquant:'att'}[info?.category] || 'other';
        const injured = factsPlayerInjured(player);
        return `<button type="button" class="facts-player-tile facts-role-${category}${injured ? ' injured' : ''}" data-facts-player="${esc(id)}" data-facts-actor="${fieldName}" aria-pressed="${id === selected}" aria-label="${esc(name + ', ' + positionName(role) + (injured ? ', blessé actuellement' : ''))}">
          <span class="facts-player-visual">${photo(player?.photo, name, 'facts-player-photo')}
            <span class="facts-player-check" aria-hidden="true">${factsActionIcon('check')}</span>
            ${injured ? `<span class="facts-player-injury" title="Blessé actuellement · la saisie de ce match reste possible" aria-hidden="true">${factsActionIcon('injury')}</span>` : ''}</span>
          <span class="facts-player-copy"><b title="${esc(name)}">${esc(name)}</b><small title="${esc(positionName(role))}"><i aria-hidden="true">${info?.icon || '◉'}</i> ${esc(role || '—')}</small>
          <span class="facts-player-state">${injured ? 'Blessé actuel' : '&nbsp;'}</span></span>
        </button>`;
      }).join('')}
    </div></div>`;
}

function factsClubName(id) {
  return club(id)?.name || 'Club';
}

function factsEventActors(match, event, type) {
  if (!event.clubId || type.mode === 'neutral') return '';
  const mainLabel = type.mode === 'substitution' ? 'Joueur entrant' : 'Joueur';
  const secondLabel = type.mode === 'substitution' ? 'Joueur sortant' : 'Passeur décisif';
  const hasSecond = ['substitution', 'assist'].includes(type.mode);
  if (event.clubId === ownClub()) {
    const options = factsOptions(factsLineupIds(match)).filter(([id]) => state.players.some(player => player.id === id));
    if (!options.length && !event.playerId) return `<p class="facts-lineup-empty">Aucun titulaire ou remplaçant sélectionné.
      <button type="button" class="panel-link" data-edit="match:${esc(match.id)}">Choisir les participants</button></p>`;
    const primary = factsActorPicker(options, 'playerId', mainLabel, event.playerId || '', type.mode === 'optional');
    const related = hasSecond ? factsActorPicker(options, 'relatedPlayerId', secondLabel, event.relatedPlayerId || '', type.mode === 'assist') : '';
    return primary + (type.mode === 'assist'
      ? `<details class="facts-extra" ${event.relatedPlayerId ? 'open' : ''}><summary>Passe décisive (facultative)</summary>${related}</details>`
      : related);
  }
  return field('playerName', mainLabel, event.playerName, 'text', 'maxlength="80"') +
    (hasSecond ? field('relatedPlayerName', secondLabel, event.relatedPlayerName, 'text', 'maxlength="80"') : '');
}

function factsEventForm(match, event) {
  const typeId = event.type || 'recovery';
  const type = matchEventTypes[typeId];
  const clubId = event.clubId ?? ownClub();
  const groupOptions = Object.entries(matchEventGroups).map(([group, [title]]) =>
    `<optgroup label="${esc(title)}">${Object.entries(matchEventTypes).filter(([,item]) => item.group === group)
      .map(([id, item]) => `<option value="${id}" ${id === typeId ? 'selected' : ''}>${item.icon} ${item.name}</option>`).join('')}</optgroup>`
  ).join('');
  return `<section class="panel facts-editor ${event.id ? 'is-editing' : ''}"><div class="facts-section-heading"><span class="facts-heading-icon">${factsActionIcon('goal')}</span><div><span class="facts-section-kicker">${event.id ? 'CORRECTION' : 'SAISIE DES ACTIONS'}</span><h2>${event.id ? 'Modifier le fait' : 'Ajouter un fait'}</h2></div></div>
    <form id="facts-event-form" class="facts-form" autocomplete="off">
      <div class="facts-quick-actions" role="group" aria-label="Actions fréquentes">${factsQuickTypes.map(id => {
        const quick = matchEventTypes[id];
        return `<button type="button" class="facts-quick-action ${quick.group}" data-facts-type="${id}" aria-pressed="${id === typeId}"><span class="fact-icon ${quick.group}" aria-hidden="true">${factsActionIcon(id)}</span><span>${quick.name}</span></button>`;
      }).join('')}</div>
      <details class="facts-more-actions" ${factsQuickTypes.includes(typeId) ? '' : 'open'}><summary>Toutes les actions</summary>
        <label class="facts-field facts-type"><span class="facts-type-label"><i class="fact-icon ${type.group}" data-facts-type-icon aria-hidden="true">${factsActionIcon(typeId)}</i> Action</span><select name="type">${groupOptions}</select></label>
      </details>
      <div class="facts-fields">
        <div class="facts-minute-input"><label for="facts-minute-input">Minute</label><div class="facts-minute-stepper">
          <button type="button" data-facts-step="-1" aria-label="Retirer une minute">−</button>
          <input id="facts-minute-input" name="minute" type="number" inputmode="numeric" min="0" max="130" value="${esc(event.minute ?? '')}" placeholder="—" ${event.legacy ? '' : 'required'}>
          <button type="button" data-facts-step="1" aria-label="Ajouter une minute">＋</button>
        </div></div>
        ${field('added', 'Temps additionnel', event.added || '', 'number', 'min="0" max="30" placeholder="Ex. 3"')}
      </div>
      <div class="facts-club-field" data-facts-club ${type.mode === 'neutral' ? 'hidden' : ''}>
        <strong>Équipe</strong><div class="facts-club-buttons" role="group" aria-label="Équipe">${[match.homeClubId, match.awayClubId].map(id =>
          `<button type="button" data-facts-side="${esc(id)}" aria-pressed="${id === clubId}">${logo(club(id), 'facts-club-crest')}<span>${esc(factsClubName(id))}</span></button>`
        ).join('')}</div>
        <input type="hidden" name="clubId" value="${esc(clubId)}">
      </div>
      <div class="facts-actors-grid" data-facts-actors>${factsEventActors(match, { ...event, clubId }, type)}</div>
      <div class="facts-form-actions"><button class="btn-primary" type="submit">${factsActionIcon('check')}${event.id ? 'Enregistrer la modification' : 'Ajouter à la chronologie'}</button>
      ${event.id ? '<button class="btn-secondary" type="button" data-facts-cancel>Annuler</button>' : ''}</div>
    </form>
  </section>`;
}

function factsTimelineRows(match) {
  const events = matchTimeline(match).filter(event => Object.hasOwn(matchEventTypes, event.type))
    .map((event, index) => ({ event, index }))
    .filter(({ event }) => !factsGroup || matchEventTypes[event.type].group === factsGroup)
    .sort((a, b) => (b.event.minute ?? -1) - (a.event.minute ?? -1) || (b.event.added || 0) - (a.event.added || 0) || b.index - a.index);
  if (!events.length) return `<p class="facts-empty">${factsGroup ? 'Aucun fait dans cette catégorie.' : 'La chronologie est vide. Ajoute le premier fait de match.'}</p>`;
  return `<ol class="facts-timeline">${events.map(({ event }) => {
    const type = matchEventTypes[event.type];
    const alignment = event.clubId === match.homeClubId ? 'home' : event.clubId === match.awayClubId ? 'away' : 'neutral';
    const minute = event.minute == null ? '—' : `${event.minute}${event.added ? `+${event.added}` : ''}′`;
    const actor = factsPlayerName(event.playerId, event.playerName);
    const related = factsPlayerName(event.relatedPlayerId, event.relatedPlayerName);
    const assisted = event.type === 'goal' && Boolean(related);
    const name = assisted ? 'But avec passe décisive' : type.name;
    const glyph = factsActionIcon(event.type) + (assisted ? '<i>✦</i>' : '');
    const moment = event.minute == null ? 'Minute non renseignée' : `Minute ${event.minute}${event.added ? ` + ${event.added}` : ''}`;
    const subtitle = type.mode === 'substitution'
      ? `${actor ? `<span><b class="facts-in" aria-label="Entrant">↑</b> ${esc(actor)}</span>` : ''}${related ? `<span><b class="facts-out" aria-label="Sortant">↓</b> ${esc(related)}</span>` : ''}`
      : `${actor ? `<span>${esc(actor)}</span>` : ''}${related ? `<span><b class="facts-assist-mark">✦</b> ${esc(related)}</span>` : ''}`;
    return `<li class="facts-event ${alignment}"><span class="facts-minute" aria-label="${esc(moment)}" title="${esc(moment)}">${esc(minute)}</span>
      <article class="facts-event-card"><span class="fact-icon ${type.group} ${assisted ? 'assisted' : ''}" aria-hidden="true">${glyph}</span><div class="facts-event-copy">
        <div class="facts-event-title"><strong>${name}</strong>${event.clubId ? `<span class="facts-event-club">${esc(factsClubName(event.clubId))}</span>` : '<span class="facts-event-club">Match</span>'}</div><div class="facts-event-people">${subtitle}</div>${event.note ? `<small>${esc(event.note)}</small>` : ''}</div>
        <div class="facts-event-actions"><button type="button" data-facts-edit="${esc(event.id)}" aria-label="Modifier · ${name}" title="Modifier">${factsActionIcon('edit')}</button><button type="button" data-facts-delete="${esc(event.id)}" aria-label="Supprimer · ${name}" title="Supprimer">${factsActionIcon('remove')}</button></div>
      </article></li>`;
  }).join('')}</ol>`;
}

function factsSummary(match) {
  const options = factsOptions([
    ...factsLineupIds(match),
    ...(match.performanceEvents || []).map(item => item.playerId),
    ...(match.keeperDuels || []).map(item => item.keeperId)
  ]);
  if (!options.length) return '';
  const player = state.players.find(item => item.id === factsSummaryPlayerId);
  const saved = (match.performanceEvents || []).find(item => item.playerId === factsSummaryPlayerId) || {};
  const duels = (match.keeperDuels || []).find(item => item.keeperId === factsSummaryPlayerId);
  const keeper = duels || (player && isGoalkeeper(player));
  return `<details class="panel facts-summary" ${factsSummaryPlayerId ? 'open' : ''}><summary>Bilan individuel sans minute</summary>
    <p>Pour chaque action, le total retenu est le plus élevé entre ce bilan et la chronologie.</p>
    ${select('factsSummaryPlayer', 'Joueur', options, factsSummaryPlayerId)}
    ${factsSummaryPlayerId ? `<form id="facts-summary-form"><div class="facts-summary-fields">
      ${ratingMetricFields.map(([key, title, icon]) => field(key, `${icon} ${title}`, saved[key] ?? '', 'number', key === 'coachAdjustment' ? 'min="-5" max="5" placeholder="0"' : 'min="0" max="999" placeholder="0"')).join('')}
      ${keeper ? field('keeperWon', '🧤 Duels du gardien gagnés', duels?.won ?? '', 'number', 'min="0" max="999" placeholder="0"') + field('keeperLost', '🧤 Duels du gardien perdus', duels?.lost ?? '', 'number', 'min="0" max="999" placeholder="0"') : ''}
      </div><button class="btn-primary" type="submit">Enregistrer le bilan</button></form>` : ''}
    </details>`;
}

function factsViewTabs() { return ''; }

function factsPage() {
  const matches = factsMatches();
  const heading = header('Faits <span>de match.</span>', 'Saisis les actions et retrouve le déroulé de chaque rencontre.',
    '<div class="facts-header-actions"><button class="btn-secondary" data-go="matches">← Rencontres</button><button class="btn-primary" data-open-fdm>▦ MODE TABLETTE</button></div>');
  const match = matches.find(item => item.id === factsMatchId) || matches[0];
  if (!match) return `${heading}<section class="panel facts-empty">Crée une rencontre pour ouvrir sa chronologie.</section>`;
  if (match.id !== factsMatchId) factsSelectMatch(match.id);
  const modes = factsViewTabs();
  if (match.forfeitSide && factsView !== 'live') return `${heading}${modes}<section class="panel facts-empty"><p>${matchForfeitLabel(match)}</p><button class="btn-secondary" data-edit="match:${esc(match.id)}">Modifier la rencontre</button></section>`;
  if (factsView === 'live') return `${heading}<div class="facts-page"><div class="facts-live-mount" aria-label="Faits de match en direct"></div></div>`;
  const events = matchTimeline(match);
  const editingEvent = events.find(event => event.id === factsEditingId) || factsQuickDraft;
  const eligible = matchCountsForPlayers(match);
  const status = eligible ? 'Pris en compte dans les statistiques' : match.competition !== 'Championnat'
    ? 'Hors championnat' : match.status !== 'played' ? 'En attente du match joué' : 'Score final à renseigner';
  const teams = [['home', match.homeClubId], ['away', match.awayClubId]];
  const score = matchHasScore(match) ? `${match.homeScore} – ${match.awayScore}` : '—';
  const team = ([side, id]) => `<div class="facts-team ${side}">${logo(club(id), 'facts-crest')}<div><small>${side === 'home' ? 'Domicile' : 'Visiteur'}</small><strong>${esc(factsClubName(id))}</strong></div></div>`;
  return `${heading}<div class="facts-page">${modes}
    <section class="panel facts-match">
      <div class="facts-match-top">${select('factsMatch', 'Rencontre', matches.map(item => [
        item.id, `${date(item.date)} · ${factsClubName(item.homeClubId)} – ${factsClubName(item.awayClubId)}`
      ]), match.id)}<button type="button" class="btn-secondary" data-edit="match:${esc(match.id)}">Modifier la rencontre</button></div>
      <div class="facts-scoreboard">${team(teams[0])}<div class="facts-score"><span>${esc(match.competition || 'Rencontre')}</span><strong>${score}</strong><small>${esc(date(match.date))}</small></div>${team(teams[1])}</div>
      <span class="facts-status ${eligible ? 'official' : ''}">${eligible ? '✓' : '◷'} ${status}</span>
    </section>
    <div class="facts-workspace">${factsEventForm(match, editingEvent)}
      <section class="panel facts-journal"><div class="facts-journal-top"><div class="facts-section-heading"><span class="facts-heading-icon">${factsActionIcon('substitution')}</span><div><span class="facts-section-kicker">LE FIL DU MATCH</span><h2>Chronologie</h2><p>${events.length} fait${events.length === 1 ? '' : 's'} enregistré${events.length === 1 ? '' : 's'}</p></div></div>
        <label class="facts-field"><span>Catégorie</span><select name="factsGroup"><option value="">Toutes</option>${Object.entries(matchEventGroups).map(([id, [title, icon]]) => `<option value="${id}" ${factsGroup === id ? 'selected' : ''}>${icon} ${title}</option>`).join('')}</select></label></div>
        <div class="facts-timeline-head"><span>Minute</span><span>Actions des deux équipes</span></div>
        <div data-facts-timeline>${factsTimelineRows(match)}</div>
      </section>
    </div>${factsSummary(match)}</div>`;
}

function factsReadEvent(form, match) {
  const values = Object.fromEntries(new FormData(form));
  const type = matchEventTypes[values.type];
  const clubId = type.mode === 'neutral' ? '' : values.clubId;
  const isOwn = clubId === ownClub();
  const previous = matchTimeline(match).find(event => event.id === factsEditingId);
  if (type.mode !== 'neutral' && ![match.homeClubId, match.awayClubId].includes(clubId)) throw Error('Choisis une équipe.');
  if (isOwn && type.mode !== 'optional' && !values.playerId) throw Error('Choisis le joueur concerné.');
  if (isOwn && type.mode === 'substitution' && !values.relatedPlayerId) throw Error('Choisis le joueur sortant.');
  if (values.playerId && values.playerId === values.relatedPlayerId) throw Error('Choisis deux joueurs différents.');
  if (values.added && values.minute === '') throw Error('Renseigne la minute avant le temps additionnel.');
  return {
    id: previous?.id || crypto.randomUUID(), type: values.type, clubId,
    minute: values.minute === '' ? null : Number(values.minute), added: Number(values.added) || 0,
    playerId: isOwn ? values.playerId || '' : '', relatedPlayerId: isOwn ? values.relatedPlayerId || '' : '',
    playerName: isOwn || !clubId ? '' : values.playerName?.trim() || '',
    relatedPlayerName: isOwn || !clubId ? '' : values.relatedPlayerName?.trim() || '',
    note: '',
    ...(previous?.legacy && previous.type === values.type ? { legacy: true } : {})
  };
}

async function factsSave(match, changes) {
  if (factsSaving) return false;
  factsSaving = true;
  try {
    await changeMatches(matches => matches.map(item => item.id === match.id
      ? { ...item, ...changes, updatedAt: new Date().toISOString() } : item));
    return true;
  } finally {
    factsSaving = false;
  }
}

async function factsChangeEvent(match, action) {
  if (factsSaving) return false;
  factsSaving = true;
  try {
    state.matches = await window.stadium.matchEvent(match.id, activeTeam()?.id, action);
    return true;
  } finally { factsSaving = false; }
}

function factsRefreshFromShared() {
  if (!fixtures().some(match => match.id === factsMatchId)) { render(); return; }
  const next = document.createElement('template');
  next.innerHTML = factsPage();
  for (const selector of ['.facts-score', '.facts-status', '.facts-journal-top p', '[data-facts-timeline]']) {
    const current = content.querySelector(selector);
    const update = next.content.querySelector(selector);
    if (current && update) current.replaceWith(update);
  }
}

content.addEventListener('change', event => {
  if (page !== 'facts') return;
  const match = fixtures().find(item => item.id === factsMatchId);
  const input = event.target;
  if (input.name === 'factsMatch' && input.value) {
    factsSelectMatch(input.value);
    render();
  } else if (input.name === 'factsGroup' && match) {
    factsGroup = input.value;
    content.querySelector('[data-facts-timeline]').innerHTML = factsTimelineRows(match);
  } else if (input.name === 'factsSummaryPlayer' && match) {
    factsSummaryPlayerId = input.value;
    const summary = input.closest('.facts-summary');
    summary.outerHTML = factsSummary(match);
    const replacement = content.querySelector('.facts-summary');
    replacement.open = true;
    replacement.querySelector('select').focus();
  } else if (input.form?.id === 'facts-event-form' && ['type', 'clubId'].includes(input.name) && match) {
    const form = input.form;
    const values = Object.fromEntries(new FormData(form));
    const type = matchEventTypes[values.type];
    const icon = form.querySelector('[data-facts-type-icon]');
    icon.className = `fact-icon ${type.group}`;
    icon.innerHTML = factsActionIcon(values.type);
    form.querySelectorAll('[data-facts-type]').forEach(button => button.setAttribute('aria-pressed', button.dataset.factsType === values.type));
    form.querySelectorAll('[data-facts-side]').forEach(button => button.setAttribute('aria-pressed', button.dataset.factsSide === values.clubId));
    form.querySelector('[data-facts-club]').hidden = type.mode === 'neutral';
    form.querySelector('[data-facts-actors]').innerHTML = factsEventActors(match, values, type);
  } else if (input.form?.id === 'facts-event-form' && ['playerId', 'relatedPlayerId'].includes(input.name)) {
    input.form.querySelectorAll(`[data-facts-actor="${input.name}"]`).forEach(button =>
      button.setAttribute('aria-pressed', button.dataset.factsPlayer === input.value));
  }
});

content.addEventListener('click', event => {
  const view = event.target.closest('[data-facts-view]');
  if (view) { factsView = view.dataset.factsView; render(); return; }
  if (event.target.closest('[data-open-fdm]')) {
    window.stadium.openFdm().catch(error => message(error.message));
    return;
  }
  const button = event.target.closest('[data-facts-type], [data-facts-player], [data-facts-step], [data-facts-side]');
  if (!button) return;
  const form = button.form;
  if (button.dataset.factsStep) {
    const minute = form.elements.minute;
    minute.value = Math.max(0, Math.min(130, (Number(minute.value) || 0) + Number(button.dataset.factsStep)));
    return;
  }
  const input = button.dataset.factsType ? form.elements.type : button.dataset.factsSide ? form.elements.clubId : form.elements[button.dataset.factsActor];
  input.value = button.dataset.factsType || button.dataset.factsSide || button.dataset.factsPlayer || '';
  input.dispatchEvent(new Event('change', { bubbles: true }));
  if (button.dataset.factsType) form.querySelector('.facts-more-actions').open = false;
});

content.addEventListener('click', async event => {
  const button = event.target.closest('[data-match-facts], [data-facts-edit], [data-facts-delete], [data-facts-cancel]');
  if (!button) return;
  event.stopImmediatePropagation();
  if (factsSaving) return;
  if (button.dataset.matchFacts) {
    factsSelectMatch(button.dataset.matchFacts);
    page = 'facts';
    factsView = 'live';
    render();
    return;
  }
  const match = fixtures().find(item => item.id === factsMatchId);
  if (!match) return;
  try {
    if (button.dataset.factsDelete) {
      if (!confirm('Supprimer ce fait de match ?')) return;
      const id = button.dataset.factsDelete;
      const previous = matchTimeline(match).find(item => item.id === id);
      if (!previous || !await factsChangeEvent(match, { id, previous })) return;
      if (factsEditingId === button.dataset.factsDelete) factsEditingId = '';
    } else {
      factsEditingId = button.dataset.factsEdit || '';
    }
    if (page === 'facts' && factsMatchId === match.id) {
      render();
      if (factsEditingId) content.querySelector('#facts-minute-input').focus();
    }
  } catch (error) {
    message(error.message || 'Impossible de modifier la chronologie.');
  }
}, true);

content.addEventListener('submit', async event => {
  const form = event.target;
  if (!['facts-event-form', 'facts-summary-form'].includes(form.id)) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (factsSaving) return;
  const match = fixtures().find(item => item.id === factsMatchId);
  if (!match) return;
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    if (form.id === 'facts-event-form') {
      const item = factsReadEvent(form, match);
      const previous = matchTimeline(match).find(event => event.id === item.id) || null;
      if (!await factsChangeEvent(match, { event: item, previous })) return;
      if (page === 'facts' && factsMatchId === match.id) {
        factsEditingId = '';
        factsQuickDraft = { type: item.type, minute: item.minute, added: item.added, clubId: item.clubId || ownClub() };
        if (factsGroup && factsGroup !== matchEventTypes[item.type].group) factsGroup = '';
        render();
        content.querySelector('[data-facts-type][aria-pressed="true"], .facts-more-actions summary').focus({ preventScroll: true });
      }
      message('Fait de match enregistré.');
    } else {
      const values = Object.fromEntries(new FormData(form));
      const playerId = factsSummaryPlayerId;
      const summary = Object.fromEntries(ratingMetricFields.map(([key]) => [key, Number(values[key]) || 0]));
      const performanceEvents = (match.performanceEvents || []).filter(item => item.playerId !== playerId);
      if (Object.values(summary).some(Boolean)) performanceEvents.push({ playerId, ...summary });
      const keeperDuels = (match.keeperDuels || []).filter(item => item.keeperId !== playerId);
      const won = Number(values.keeperWon) || 0, lost = Number(values.keeperLost) || 0;
      if (won || lost) keeperDuels.push({ keeperId: playerId, won, lost });
      if (!await factsSave(match, { performanceEvents, keeperDuels })) return;
      if (page === 'facts' && factsMatchId === match.id) render();
      message('Bilan individuel enregistré.');
    }
  } catch (error) {
    message(error.message || 'Enregistrement impossible.');
  } finally {
    button.disabled = false;
  }
}, true);
