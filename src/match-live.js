const liveEventModel = typeof module !== 'undefined' ? require('./match-events.js') : { matchTimeline, matchEventTypes };

function liveClockFor(match) {
  return match.liveClock || { phase: 'first', elapsedSeconds: 0, startedAt: null, firstEndSeconds: null, halfMinutes: 45 };
}

function liveElapsed(clock, now = Date.now()) {
  return clock.elapsedSeconds + (clock.startedAt === null ? 0 : Math.max(0, Math.floor((now - clock.startedAt) / 1000)));
}

function liveDisplaySeconds(clock, now = Date.now()) {
  const elapsed = liveElapsed(clock, now);
  return clock.firstEndSeconds == null || clock.phase === 'break' ? elapsed : clock.halfMinutes * 60 + elapsed - clock.firstEndSeconds;
}

function liveScore(match, clubId) {
  const score = { home: 0, away: 0 };
  for (const event of liveEventModel.matchTimeline(match, clubId)) {
    if (!['goal', 'penaltyGoal', 'ownGoal'].includes(event.type)) continue;
    if (![match.homeClubId, match.awayClubId].includes(event.clubId)) continue;
    const home = event.clubId === match.homeClubId;
    score[(event.type === 'ownGoal' ? !home : home) ? 'home' : 'away']++;
  }
  return score;
}

function liveLineupFor(match, saved, rosterIds) {
  if (match.liveLineup) return match.liveLineup;
  const roster = new Set(rosterIds);
  const starters = [...new Set(Object.values(saved?.assignments || {}).filter(id => roster.has(id)))];
  const rostered = [...new Set([...(match.participantIds || []), ...(saved?.benchIds || []),
    ...(saved?.participantIds || [])].filter(id => roster.has(id) && !starters.includes(id)))];
  if (starters.length) return { starters, bench: rostered };
  const bench = new Set(saved?.benchIds || []);
  const suggested = rostered.filter(id => !bench.has(id)).slice(0, 11);
  return { starters: suggested, bench: rostered.filter(id => !suggested.includes(id)) };
}

function liveLineupProgress(match, clubId, now = Date.now()) {
  const clock = liveClockFor(match);
  const end = liveElapsed(clock, now);
  const active = new Map((match.liveLineup?.starters || []).map(id => [id, 0]));
  const totals = new Map([...active.keys()].map(id => [id, 0]));
  const events = liveEventModel.matchTimeline(match, clubId)
    .filter(event => event.clubId === clubId && ['substitution', 'playerEnter', 'playerExit'].includes(event.type))
    .map(event => {
      const displayed = ((event.minute || 0) + (event.added || 0)) * 60;
      const elapsed = event.elapsedSeconds ?? (clock.firstEndSeconds != null && displayed > clock.halfMinutes * 60
        ? clock.firstEndSeconds + displayed - clock.halfMinutes * 60 : displayed);
      return { event, elapsed: Math.min(end, elapsed) };
    }).sort((a, b) => a.elapsed - b.elapsed);
  const leave = (id, elapsed) => {
    if (!active.has(id)) return;
    totals.set(id, totals.get(id) + elapsed - active.get(id));
    active.delete(id);
  };
  const enter = (id, elapsed) => {
    if (!id || active.has(id)) return;
    active.set(id, elapsed);
    if (!totals.has(id)) totals.set(id, 0);
  };
  for (const { event, elapsed } of events) {
    if (event.type === 'substitution') {
      leave(event.relatedPlayerId, elapsed);
      enter(event.playerId, elapsed);
    } else if (event.type === 'playerExit') leave(event.playerId, elapsed);
    else enter(event.playerId, elapsed);
  }
  for (const [id, since] of active) totals.set(id, totals.get(id) + end - since);
  return { onPitch: new Set(active.keys()), totals };
}

function livePlayingTime(match, clubId) {
  if (!match.liveLineup || !match.liveClock || match.liveClock.phase !== 'ended') return null;
  return liveLineupProgress(match, clubId).totals;
}

function stopLiveClock(match, now = Date.now()) {
  const clock = liveClockFor(match);
  if (!match.liveStarted || clock.phase === 'ended') return match;
  return { ...match, liveClock: { ...clock, phase: 'ended', startedAt: null, elapsedSeconds: liveElapsed(clock, now) } };
}

function editMatchEvents(match, clubId, action) {
  const entries = liveEventModel.matchTimeline(match, clubId).slice();
  const index = entries.findIndex(item => item.id === (action.event?.id || action.id));
  const current = entries[index] || null;
  if (JSON.stringify(current) !== JSON.stringify(action.previous ?? null)) {
    throw Error('Ce fait a été modifié dans une autre fenêtre. Réessaie depuis la chronologie.');
  }
  if (action.event) {
    if (index < 0) entries.push(action.event);
    else entries[index] = action.event;
  } else if (index >= 0) entries.splice(index, 1);
  return { ...match, timeline: entries, goalEvents: [], cardEvents: [] };
}

function applyLiveCommand(match, command, context) {
  if (match.status === 'played') throw Error('Cette rencontre est déjà terminée.');
  const { clubId, rosterIds, formation, now, newId } = context;
  const clock = liveClockFor(match);
  const elapsed = liveElapsed(clock, now);
  const lineup = liveLineupFor(match, formation, rosterIds);
  const onPitch = liveLineupProgress({ ...match, liveLineup: lineup }, clubId, now).onPitch;
  const freeze = () => ({ ...clock, elapsedSeconds: elapsed, startedAt: null });
  const history = match.liveUndo || [];
  const eventTime = () => {
    const display = liveDisplaySeconds(clock, now);
    const limit = clock.halfMinutes * (clock.phase === 'second' ? 2 : 1);
    const minute = Math.ceil(display / 60);
    return { minute: Math.min(limit, minute), added: Math.max(0, minute - limit), elapsedSeconds: elapsed,
      recordedAt: new Date(now).toISOString(), source: 'tablet' };
  };
  const saveEvent = (event, previous = null) => ({
    ...editMatchEvents(match, clubId, { event, previous }),
    liveUndo: [...history.slice(-39), { event, previous }]
  });
  if (command.type === 'lineup') {
    if (match.liveStarted) throw Error('La feuille de match est verrouillée depuis le coup d’envoi.');
    const roster = new Set(rosterIds);
    const starters = Array.isArray(command.starters) ? [...new Set(command.starters)] : [];
    const bench = Array.isArray(command.bench) ? [...new Set(command.bench)] : [];
    if (!starters.length || starters.some(id => bench.includes(id)) || [...starters, ...bench].some(id => !roster.has(id))) {
      throw Error('Sélectionne les titulaires et les remplaçants de cette équipe.');
    }
    const halfMinutes = command.halfMinutes;
    if (!Number.isInteger(halfMinutes) || halfMinutes < 10 || halfMinutes > 60) throw Error('Durée de mi-temps invalide.');
    return { ...match, liveClock: { ...clock, halfMinutes }, liveLineup: { starters, bench }, participantIds: [...starters, ...bench] };
  }
  if (command.type === 'clock') {
    if (!lineup.starters.length) throw Error('Sélectionne les titulaires avant le coup d’envoi.');
    if (clock.phase === 'ended') throw Error('Le chronomètre est terminé.');
    const next = clock.startedAt !== null ? freeze() : {
      ...clock, phase: clock.phase === 'break' ? 'second' : clock.phase,
      startedAt: now - (clock.resumeOffsetMs || 0), resumeOffsetMs: 0
    };
    if (clock.startedAt !== null) next.resumeOffsetMs = (now - clock.startedAt) % 1000;
    return { ...match, liveClock: next, liveLineup: lineup, liveStarted: true,
      participantIds: [...lineup.starters, ...lineup.bench] };
  }
  if (command.type === 'clock-reset') {
    return { ...match, liveClock: { ...clock, phase: 'first', elapsedSeconds: 0, startedAt: null, firstEndSeconds: null, resumeOffsetMs: 0 }, liveStarted: true, liveLineup: lineup };
  }
  if (command.type === 'clock-set') {
    const seconds = Number(command.seconds);
    const max = clock.halfMinutes * 120;
    if (!Number.isInteger(seconds) || seconds < 0 || seconds > max) throw Error(`Saisis un temps entre 0 et ${max} secondes.`);
    const firstHalf = clock.halfMinutes * 60;
    const second = seconds > firstHalf;
    return { ...match, liveClock: { ...clock, phase: second ? 'second' : 'first', elapsedSeconds: second ? seconds - firstHalf : seconds, firstEndSeconds: second ? firstHalf : null, startedAt: null, resumeOffsetMs: 0 }, liveStarted: true, liveLineup: lineup };
  }
  if (command.type === 'half') {
    if (!match.liveStarted || clock.phase !== 'first') throw Error('La première mi-temps doit être en cours.');
    return { ...match, liveClock: { ...freeze(), phase: 'break', firstEndSeconds: elapsed, resumeOffsetMs: 0 } };
  }
  if (command.type === 'stop') {
    if (!match.liveStarted) throw Error('Le chronomètre n’a pas démarré.');
    return stopLiveClock(match, now);
  }
  if (command.type === 'undo') {
    const last = history.at(-1);
    if (!last || command.id !== last.event.id) throw Error('La dernière saisie a déjà changé.');
    return {
      ...editMatchEvents(match, clubId, { id: last.event.id, event: last.previous, previous: last.event }),
      liveUndo: history.slice(0, -1)
    };
  }
  if (command.type !== 'action') throw Error('Action inconnue.');
  if (!match.liveStarted) throw Error('Démarre le chronomètre avant de saisir une action.');
  if (clock.phase === 'ended') throw Error('Le chronomètre est terminé.');
  const type = command.eventType;
  const opponent = command.opponent === true;
  const playerId = opponent ? '' : command.playerId;
  const relatedPlayerId = command.relatedPlayerId;
  if (opponent && type !== 'goal') throw Error('Action adverse indisponible.');
  if (!opponent && ![...lineup.starters, ...lineup.bench].includes(playerId)) throw Error('Choisis un joueur sur la feuille de match.');
  if (type === 'assist') {
    const lastGoal = liveEventModel.matchTimeline(match, clubId).filter(event => event.type === 'goal' && event.clubId === clubId).at(-1);
    if (!lastGoal || lastGoal.relatedPlayerId || lastGoal.playerId === playerId) throw Error('Le dernier but doit avoir un buteur différent et une passe libre.');
    return saveEvent({ ...lastGoal, relatedPlayerId: playerId }, lastGoal);
  }
  if (['goal', 'penaltyGoal', 'shotOnTarget', 'save', 'recovery', 'turnover', 'foul'].includes(type) &&
      !opponent && !onPitch.has(playerId)) throw Error('Le joueur sélectionné est sur le banc.');
  const kinds = liveEventModel.matchEventTypes;
  if (!Object.hasOwn(kinds, type) || ['neutral', 'optional'].includes(kinds[type].mode)) {
    throw Error('Action indisponible.');
  }
  if (type === 'substitution' && (!onPitch.has(relatedPlayerId) || onPitch.has(playerId))) {
    throw Error('Choisis un joueur sur le terrain et son remplaçant.');
  }
  if ((type === 'playerExit' && !onPitch.has(playerId)) || (type === 'playerEnter' && onPitch.has(playerId))) {
    throw Error('Ce joueur est déjà dans cet état.');
  }
  const event = {
    id: newId(), type, clubId: opponent ? (clubId === match.homeClubId ? match.awayClubId : match.homeClubId) : clubId,
    playerId, relatedPlayerId: type === 'substitution' ? relatedPlayerId : '', ...eventTime()
  };
  return saveEvent(event);
}

if (typeof module !== 'undefined') module.exports = { editMatchEvents, applyLiveCommand, stopLiveClock };
