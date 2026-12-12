const matchEventGroups = {
  attack: ['Attaque', '🎯'],
  possession: ['Possession', '↔'],
  defense: ['Défense', '🛡'],
  keeper: ['Gardien', '🧤'],
  duels: ['Duels', '⚔'],
  discipline: ['Discipline', '⚑'],
  match: ['Temps forts', '⏱']
};

// Each action can contribute to several counters (e.g. a shot on target is also a shot).
const matchEventTypes = Object.fromEntries([
  ['goal', 'attack', '⚽', 'But', ['goals', 'shots', 'shotsOnTarget'], 'assist'],
  ['penaltyGoal', 'attack', '⚽', 'Penalty marqué', ['goals', 'penaltiesScored', 'shots', 'shotsOnTarget']],
  ['ownGoal', 'attack', '↶', 'But contre son camp', ['ownGoals']],
  ['shotOnTarget', 'attack', '🎯', 'Tir cadré', ['shotsOnTarget', 'shots']],
  ['shotOffTarget', 'attack', '↗', 'Tir non cadré', ['shotsOffTarget', 'shots']],
  ['shotBlocked', 'attack', '⛔', 'Tir contré', ['shotsBlocked', 'shots']],
  ['woodwork', 'attack', '▥', 'Poteau / barre', ['woodwork', 'shots']],
  ['penaltyMissed', 'attack', '×', 'Penalty non cadré / montant', ['penaltiesMissed', 'shots']],
  ['penaltyStopped', 'attack', '🧤', 'Penalty arrêté par le gardien', ['penaltiesMissed', 'shots', 'shotsOnTarget']],
  ['chanceMissed', 'attack', '◇', 'Occasion nette manquée', ['chancesMissed']],
  ['offside', 'attack', '🚩', 'Hors-jeu', ['offsides']],
  ['passComplete', 'possession', '➜', 'Passe réussie', ['passesCompleted']],
  ['passFailed', 'possession', '↯', 'Passe manquée', ['passesFailed', 'turnovers']],
  ['keyPass', 'possession', '✦', 'Passe clé', ['keyPasses', 'passesCompleted']],
  ['throughBall', 'possession', '⇢', 'Passe en profondeur réussie', ['throughBalls', 'passesCompleted']],
  ['longPass', 'possession', '⤴', 'Passe longue réussie', ['longPasses', 'passesCompleted']],
  ['crossComplete', 'possession', '↪', 'Centre réussi', ['crossesCompleted', 'passesCompleted']],
  ['crossFailed', 'possession', '⤬', 'Centre manqué', ['crossesFailed', 'passesFailed', 'turnovers']],
  ['dribbleWon', 'possession', '〽', 'Dribble réussi', ['successfulDribbles']],
  ['dribbleLost', 'possession', '×', 'Dribble manqué', ['failedDribbles', 'turnovers']],
  ['turnover', 'possession', '↓', 'Perte de balle', ['turnovers']],
  ['badTouch', 'possession', '⊘', 'Contrôle manqué', ['badTouches', 'turnovers']],
  ['recovery', 'defense', '↑', 'Récupération de balle', ['recoveries']],
  ['interception', 'defense', '⚡', 'Interception', ['interceptions', 'recoveries']],
  ['tackleWon', 'defense', '🛡', 'Tacle réussi', ['tackles']],
  ['tackleLost', 'defense', '↘', 'Tacle manqué', ['tacklesMissed']],
  ['defensiveReturn', 'defense', '↩', 'Retour défensif', ['defensiveReturns']],
  ['block', 'defense', '■', 'Tir bloqué', ['blocks']],
  ['clearance', 'defense', '⇧', 'Dégagement', ['clearances']],
  ['goalLineClearance', 'defense', '▰', 'Sauvetage sur la ligne', ['goalLineClearances', 'clearances']],
  ['errorShot', 'defense', '⚠', 'Erreur menant à un tir', ['errorsToShot']],
  ['errorGoal', 'defense', '‼', 'Erreur menant à un but', ['errorsToGoal']],
  ['save', 'keeper', '🧤', 'Arrêt du gardien', ['saves']],
  ['penaltySave', 'keeper', '✋', 'Penalty arrêté', ['penaltySaves', 'saves']],
  ['keeperWon', 'keeper', '✓', 'Duel gardien gagné', ['keeperWon']],
  ['keeperLost', 'keeper', '×', 'Duel gardien perdu', ['keeperLost']],
  ['keeperClaim', 'keeper', '⇣', 'Sortie aérienne réussie', ['keeperClaims']],
  ['keeperSweeper', 'keeper', '⇥', 'Sortie au sol réussie', ['keeperSweeps']],
  ['keeperFailed', 'keeper', '!', 'Sortie gardien manquée', ['keeperErrors']],
  ['duelWon', 'duels', '💪', 'Duel au sol gagné', ['physicalDuelsWon']],
  ['duelLost', 'duels', '↘', 'Duel au sol perdu', ['physicalDuelsLost']],
  ['aerialWon', 'duels', '⤒', 'Duel aérien gagné', ['aerialWon', 'physicalDuelsWon']],
  ['aerialLost', 'duels', '⤓', 'Duel aérien perdu', ['aerialLost', 'physicalDuelsLost']],
  ['foul', 'discipline', '⚐', 'Faute commise', ['fouls']],
  ['foulWon', 'discipline', '♧', 'Faute subie', ['foulsWon']],
  ['penaltyWon', 'discipline', '⊕', 'Penalty obtenu', ['penaltiesWon', 'foulsWon']],
  ['penaltyConceded', 'discipline', '⊖', 'Penalty concédé', ['penaltiesConceded', 'fouls']],
  ['yellow', 'discipline', '🟨', 'Carton jaune', ['yellowCards']],
  ['secondYellow', 'discipline', '🟨', 'Second jaune · expulsion', ['yellowCards', 'redCards']],
  ['red', 'discipline', '🟥', 'Carton rouge direct', ['redCards']],
  ['white', 'discipline', '⬜', 'Carton blanc', ['whiteCards']],
  ['substitution', 'match', '⇄', 'Remplacement', ['substitutionsIn'], 'substitution'],
  ['playerEnter', 'match', '↑', 'Entrée en jeu', []],
  ['playerExit', 'match', '↓', 'Sortie du terrain', []],
  ['injury', 'match', '✚', 'Blessure', ['injuries']],
  ['corner', 'match', '⚑', 'Corner', [], 'optional'],
  ['freeKick', 'match', '◉', 'Coup franc', [], 'optional'],
  ['throwIn', 'match', '⤴', 'Touche', [], 'optional'],
  ['var', 'match', '▣', 'Vérification vidéo', [], 'optional'],
  ['disallowedGoal', 'match', '⊘', 'But annulé', [], 'optional'],
  ['kickoff', 'match', '▷', 'Coup d’envoi', [], 'neutral'],
  ['halfTime', 'match', 'Ⅱ', 'Mi-temps', [], 'neutral'],
  ['fullTime', 'match', '■', 'Fin du match', [], 'neutral'],
  ['shootoutScored', 'match', '✓', 'Tir au but marqué', ['shootoutScored']],
  ['shootoutMissed', 'match', '×', 'Tir au but manqué', ['shootoutMissed']],
  ['shootoutSaved', 'match', '🧤', 'Tir au but arrêté', ['shootoutSaved']],
  ['other', 'match', '⋯', 'Autre fait de match', [], 'optional']
].map(([key, group, icon, name, metrics, mode]) => [key, { group, icon, name, metrics, mode }]));

const matchMetricLabels = Object.fromEntries(Object.values(matchEventTypes)
  .filter(type => type.metrics.length)
  .map(type => [type.metrics[0], type]));
Object.assign(matchMetricLabels, {
  goals: { name: 'Buts', icon: '⚽', group: 'attack' },
  assists: { name: 'Passes décisives', icon: '✦', group: 'possession' },
  shots: { name: 'Tirs', icon: '🎯', group: 'attack' },
  yellowCards: { name: 'Cartons jaunes', icon: '🟨', group: 'discipline' },
  redCards: { name: 'Cartons rouges', icon: '🟥', group: 'discipline' },
  substitutionsOut: { name: 'Sorties sur remplacement', icon: '↓', group: 'match' }
});

function matchHasScore(match) {
  return [match.homeScore, match.awayScore].every(score => Number.isInteger(score) && score >= 0);
}

function statusWithFinalScore(match, now = new Date()) {
  const status = match.status || 'planned';
  if (status === 'played' || !matchHasScore(match)) return status;
  const kickoff = match.date ? new Date(`${match.date}T${match.time || '00:00'}`) : null;
  return !kickoff || kickoff <= now ? 'played' : status;
}

function matchForfeitLabel(match) {
  if (match.forfeitSide === 'home') return 'Forfait domicile';
  if (match.forfeitSide === 'away') return 'Forfait visiteur';
  return '';
}

function matchCountsForPlayers(match) {
  return !matchForfeitLabel(match) && match.status === 'played' && match.competition === 'Championnat' && matchHasScore(match);
}

function matchTimeline(match, legacyClub = ownClub()) {
  if (Array.isArray(match.timeline)) return match.timeline;
  const cardTypes = { yellowCards: 'yellow', redCards: 'red', whiteCards: 'white' };
  return [
    ...(match.goalEvents || []).map((goal, index) => ({
      id: `legacy-goal-${index}`, type: 'goal', clubId: legacyClub, playerId: goal.scorerId, relatedPlayerId: goal.assistId, legacy: true
    })),
    ...(match.cardEvents || []).filter(card => Object.hasOwn(cardTypes, card.type)).map((card, index) => ({
      id: `legacy-card-${index}`, type: cardTypes[card.type], clubId: legacyClub, playerId: card.playerId, legacy: true
    }))
  ];
}

function matchGoalLinks(match) {
  return matchTimeline(match)
    .filter(event => event.type === 'goal' && event.clubId === ownClub())
    .map(event => ({ scorerId: event.playerId, assistId: event.relatedPlayerId }));
}

function matchPlayerMetrics(match) {
  const result = new Map();
  const get = id => {
    if (!result.has(id)) result.set(id, {});
    return result.get(id);
  };
  const increment = (id, key) => {
    if (!id) return;
    const stats = get(id);
    stats[key] = (stats[key] || 0) + 1;
  };
  (match.participantIds || []).filter(Boolean).forEach(get);
  for (const event of matchTimeline(match)) {
    const type = Object.hasOwn(matchEventTypes, event.type) && matchEventTypes[event.type];
    if (!type || event.clubId !== ownClub()) continue;
    // Historic goal summaries did not carry a shot breakdown.
    for (const key of event.legacy && event.type === 'goal' ? ['goals'] : type.metrics) {
      increment(event.playerId, key);
    }
    if (event.relatedPlayerId && event.relatedPlayerId !== event.playerId) {
      if (type.mode === 'assist') increment(event.relatedPlayerId, 'assists');
      if (type.mode === 'substitution') increment(event.relatedPlayerId, 'substitutionsOut');
    }
    if (event.playerId) get(event.playerId);
  }
  // Match summaries and timestamped actions can describe the same plays.
  for (const item of match.performanceEvents || []) {
    if (!item.playerId) continue;
    const metrics = get(item.playerId);
    for (const [key] of ratingMetricFields) {
      const value = Number(item[key]) || 0;
      metrics[key] = key === 'coachAdjustment' ? value : Math.max(metrics[key] || 0, value);
    }
  }
  for (const item of match.keeperDuels || []) {
    if (!item.keeperId) continue;
    const metrics = get(item.keeperId);
    metrics.keeperWon = Math.max(metrics.keeperWon || 0, Number(item.won) || 0);
    metrics.keeperLost = Math.max(metrics.keeperLost || 0, Number(item.lost) || 0);
  }
  return result;
}

function matchProfileDetails(stats, hideInjury = false) {
  const metrics = Object.entries(matchMetricLabels)
    .filter(([key]) => stats[key] > 0 && !['goals','assists','yellowCards','redCards','whiteCards',...(hideInjury?['injuries']:[])].includes(key));
  if (!metrics.length && !stats.secondsPlayed) return '';
  return `<details class="match-profile-details"><summary>Faits de match</summary><ul>${stats.secondsPlayed ? `<li><span class="fact-icon match" aria-hidden="true">⏱</span><span>Temps de jeu</span><strong>${Math.floor(stats.secondsPlayed / 60)} min</strong></li>` : ''}${metrics.map(([key, type]) =>
    `<li><span class="fact-icon ${type.group}" aria-hidden="true">${type.icon}</span><span>${type.name}</span><strong>${stats[key]}</strong></li>`
  ).join('')}</ul></details>`;
}
if (typeof module !== 'undefined') module.exports = { matchEventTypes, matchTimeline, matchHasScore, statusWithFinalScore };
