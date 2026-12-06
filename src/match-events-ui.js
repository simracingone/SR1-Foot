let factsMatchId = '';
let factsEditingId = '';
let factsGroup = '';
let factsSummaryPlayerId = '';
let factsSaving = false;
let factsQuickDraft = {};
const factsQuickTypes = [
  'recovery', 'turnover', 'goal', 'shotOnTarget', 'keyPass', 'tackleWon', 'foul', 'substitution'
];

function factsMatches() {
  return fixtures().slice().sort((a, b) => {
    const priority = match => matchCountsForPlayers(match) ? 2 : match.status === 'played' ? 1 : 0;
    return priority(b) - priority(a) || (b.date || '').localeCompare(a.date || '');
  });
}

function factsSelectMatch(id) {
  factsMatchId = id;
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
  return `<div class="facts-quick-player-field"><strong>${title}</strong>
    <input type="hidden" name="${fieldName}" value="${esc(selected)}">
    <div class="facts-quick-players" role="group" aria-label="${title}">
      ${options.map(([id, name]) => {
        const player = state.players.find(item => item.id === id);
        const role = primaryPosition(player);
        return `<button type="button" class="facts-player-tile" data-facts-player="${esc(id)}" data-facts-actor="${fieldName}" aria-pressed="${id === selected}">
          ${photo(player?.photo, name, 'facts-player-photo')}<span><b>${esc(name)}</b><small title="${esc(positionName(role))}">${esc(role || '—')}</small></span>
        </button>`;
      }).join('')}
      ${clearable ? `<button type="button" class="facts-player-clear" data-facts-player="" data-facts-actor="${fieldName}" aria-pressed="${!selected}">Aucun</button>` : ''}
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
  return `<section class="panel facts-editor ${event.id ? 'is-editing' : ''}"><h2>${event.id ? 'Modifier le fait' : 'Ajouter un fait'}</h2>
    <form id="facts-event-form" class="facts-form" autocomplete="off">
      <div class="facts-quick-actions" role="group" aria-label="Actions fréquentes">${factsQuickTypes.map(id => {
        const quick = matchEventTypes[id];
        return `<button type="button" class="facts-quick-action ${quick.group}" data-facts-type="${id}" aria-pressed="${id === typeId}"><span class="fact-icon ${quick.group}" aria-hidden="true">${quick.icon}</span><span>${quick.name}</span></button>`;
      }).join('')}</div>
      <details class="facts-more-actions" ${factsQuickTypes.includes(typeId) ? '' : 'open'}><summary>Toutes les actions</summary>
        <label class="facts-field facts-type"><span class="facts-type-label"><i class="fact-icon ${type.group}" data-facts-type-icon aria-hidden="true">${type.icon}</i> Action</span><select name="type">${groupOptions}</select></label>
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
          `<button type="button" data-facts-side="${esc(id)}" aria-pressed="${id === clubId}">${esc(factsClubName(id))}</button>`
        ).join('')}</div>
        <input type="hidden" name="clubId" value="${esc(clubId)}">
      </div>
      <div data-facts-actors>${factsEventActors(match, { ...event, clubId }, type)}</div>
      <details class="facts-extra" ${event.note ? 'open' : ''}><summary>Note facultative</summary>
        <label class="facts-field"><span class="visually-hidden">Note du fait</span><textarea name="note" rows="2" maxlength="240" placeholder="Ex. récupération haute sur le côté droit">${esc(event.note)}</textarea></label>
      </details>
      <div class="facts-form-actions"><button class="btn-primary" type="submit">${event.id ? 'Enregistrer la modification' : '＋ Ajouter à la chronologie'}</button>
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
    const glyph = assisted ? '⚽<i>✦</i>' : type.mode === 'substitution' ? '<span class="facts-in">↑</span><span class="facts-out">↓</span>' : type.icon;
    const moment = event.minute == null ? 'Minute non renseignée' : `Minute ${event.minute}${event.added ? ` + ${event.added}` : ''}`;
    const subtitle = type.mode === 'substitution'
      ? `${actor ? `<span><b class="facts-in" aria-label="Entrant">↑</b> ${esc(actor)}</span>` : ''}${related ? `<span><b class="facts-out" aria-label="Sortant">↓</b> ${esc(related)}</span>` : ''}`
      : `${actor ? `<span>${esc(actor)}</span>` : ''}${related ? `<span><b class="facts-assist-mark">✦</b> ${esc(related)}</span>` : ''}`;
    return `<li class="facts-event ${alignment}"><span class="facts-minute" aria-label="${esc(moment)}" title="${esc(moment)}">${esc(minute)}</span>
      <article class="facts-event-card"><span class="fact-icon ${type.group} ${assisted ? 'assisted' : ''}" aria-hidden="true">${glyph}</span><div class="facts-event-copy">
        <strong>${name}</strong>${subtitle}${event.note ? `<small>${esc(event.note)}</small>` : ''}</div>
        <div class="facts-event-actions"><button type="button" data-facts-edit="${esc(event.id)}" aria-label="Modifier · ${name}" title="Modifier">✎</button><button type="button" data-facts-delete="${esc(event.id)}" aria-label="Supprimer · ${name}" title="Supprimer">×</button></div>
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
      ${futMetricFields.map(([key, title, icon]) => field(key, `${icon} ${title}`, saved[key] ?? '', 'number', key === 'coachAdjustment' ? 'min="-5" max="5" placeholder="0"' : 'min="0" max="999" placeholder="0"')).join('')}
      ${keeper ? field('keeperWon', '🧤 Duels du gardien gagnés', duels?.won ?? '', 'number', 'min="0" max="999" placeholder="0"') + field('keeperLost', '🧤 Duels du gardien perdus', duels?.lost ?? '', 'number', 'min="0" max="999" placeholder="0"') : ''}
      </div><button class="btn-primary" type="submit">Enregistrer le bilan</button></form>` : ''}
    </details>`;
}

function factsPage() {
  const matches = factsMatches();
  const heading = header('Faits <span>de match.</span>', 'Saisis les actions et retrouve le déroulé de chaque rencontre.',
    '<div class="facts-header-actions"><button class="btn-secondary" data-go="matches">← Rencontres</button><button class="btn-primary" data-open-fdm>▦ MODE TABLETTE</button></div>');
  const match = matches.find(item => item.id === factsMatchId) || matches[0];
  if (!match) return `${heading}<section class="panel facts-empty">Crée une rencontre pour ouvrir sa chronologie.</section>`;
  if (match.id !== factsMatchId) factsSelectMatch(match.id);
  const events = matchTimeline(match);
  const editingEvent = events.find(event => event.id === factsEditingId) || factsQuickDraft;
  const eligible = matchCountsForPlayers(match);
  const status = eligible ? 'Pris en compte dans les statistiques' : match.competition !== 'Championnat'
    ? 'Hors championnat' : match.status !== 'played' ? 'En attente du match joué' : 'Score final à renseigner';
  const teams = [['home', match.homeClubId], ['away', match.awayClubId]];
  const score = matchHasScore(match) ? `${match.homeScore} – ${match.awayScore}` : '—';
  const team = ([side, id]) => `<div class="facts-team ${side}">${logo(club(id), 'facts-crest')}<div><small>${side === 'home' ? 'Domicile' : 'Visiteur'}</small><strong>${esc(factsClubName(id))}</strong></div></div>`;
  return `${heading}<div class="facts-page">
    <section class="panel facts-match">
      <div class="facts-match-top">${select('factsMatch', 'Rencontre', matches.map(item => [
        item.id, `${date(item.date)} · ${factsClubName(item.homeClubId)} – ${factsClubName(item.awayClubId)}`
      ]), match.id)}<button type="button" class="btn-secondary" data-edit="match:${esc(match.id)}">Modifier la rencontre</button></div>
      <div class="facts-scoreboard">${team(teams[0])}<div class="facts-score"><span>${esc(match.competition || 'Rencontre')}</span><strong>${score}</strong><small>${esc(date(match.date))}</small></div>${team(teams[1])}</div>
      <span class="facts-status ${eligible ? 'official' : ''}">${eligible ? '✓' : '◷'} ${status}</span>
    </section>
    <div class="facts-workspace">${factsEventForm(match, editingEvent)}
      <section class="panel facts-journal"><div class="facts-journal-top"><div><h2>Chronologie</h2><p>${events.length} fait${events.length === 1 ? '' : 's'} enregistré${events.length === 1 ? '' : 's'}</p></div>
        <label class="facts-field"><span>Catégorie</span><select name="factsGroup"><option value="">Toutes</option>${Object.entries(matchEventGroups).map(([id, [title, icon]]) => `<option value="${id}" ${factsGroup === id ? 'selected' : ''}>${icon} ${title}</option>`).join('')}</select></label></div>
        <div class="facts-timeline-head"><span>${esc(factsClubName(match.homeClubId))}</span><span>Minute</span><span>${esc(factsClubName(match.awayClubId))}</span></div>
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
    note: values.note.trim(),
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
    icon.textContent = type.icon;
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
      const summary = Object.fromEntries(futMetricFields.map(([key]) => [key, Number(values[key]) || 0]));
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
