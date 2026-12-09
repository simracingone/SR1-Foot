function studioStatsPoster(layout, { text, fit, picture }) {
  const width = 1120, margin = 52, contentWidth = width - 2 * margin;
  const ink = '#20344e', muted = '#526681';
  const colors = {
    blue: ['#edf3ff', '#3155a8'], green: ['#e7f6ef', '#196748'],
    violet: ['#f1ebff', '#6540a6'], amber: ['#fff3d4', '#855819'],
    red: ['#fff0f2', '#a23b55'], gray: ['#edf2f7', '#4b5e76']
  };
  const isClub = layout === 'club', totals = stats();
  const players = roster(), own = ownClub(), active = club(own);
  const matches = fixtures().filter(match => match.status === 'played')
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const record = { wins: 0, draws: 0, losses: 0, goals: 0, conceded: 0 };
  for (const match of matches.filter(matchHasScore)) {
    const [scored, conceded] = match.homeClubId === own
      ? [match.homeScore, match.awayScore] : [match.awayScore, match.homeScore];
    record[scored > conceded ? 'wins' : scored < conceded ? 'losses' : 'draws']++;
    record.goals += scored;
    record.conceded += conceded;
  }
  const goals = [...totals.values()].reduce((sum, item) => sum + item.goals, 0);
  const assists = [...totals.values()].reduce((sum, item) => sum + item.assists, 0);
  const initials = name => String(name || 'FC').slice(0, 2).toUpperCase();
  const rect = (x, y, w, h, fill, radius = 12) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}"/>`;
  const caption = (x, y, value, anchor = 'start') => text(x, y, value, 15, muted, 700, anchor);
  const header = `${rect(margin, 42, contentWidth, 170, '#eef3fd', 20)}
    ${rect(margin + 22, 65, 78, 78, '#fff')}${picture(active?.logo, margin + 31, 74, 60, 60, initials(active?.name))}
    ${text(margin + 120, 97, fit(active?.name || 'Club', 46), 25, ink, 750)}
    ${caption(margin + 120, 126, fit([activeTeam()?.name, activeSeasonName()].filter(Boolean).join(' · '), 64))}
    ${text(margin + 22, 184, isClub ? 'Statistiques du club' : 'Statistiques des joueurs', 42, ink, 850)}`;
  const indicators = isClub ? [
    ['Victoires', record.wins, 'green'], ['Nuls', record.draws, 'blue'], ['Défaites', record.losses, 'red'],
    ['Buts marqués', record.goals, 'violet'], ['Buts encaissés', record.conceded, 'amber']
  ] : [['Joueurs', players.length, 'blue'], ['Buts', goals, 'green'], ['Passes décisives', assists, 'violet']];
  const gap = 10, cardWidth = (contentWidth - gap * (indicators.length - 1)) / indicators.length;
  let body = header + indicators.map(([title, value, color], index) => {
    const x = margin + index * (cardWidth + gap), [fill, foreground] = colors[color];
    return `${rect(x, 227, cardWidth, 80, fill)}${text(x + 13, 264, value, 30, foreground, 850)}
      ${text(x + 13, 289, title, 15, foreground, 680)}`;
  }).join('');

  let y = 345;
  if (isClub) {
    const w = contentWidth, rowHeight = 45;
    body += `${rect(margin, y, w, 80 + Math.max(matches.length, 1) * rowHeight, '#fff', 15)}
      ${text(margin + 16, y + 34, 'Résultats de la saison', 25, ink, 800)}`;
    y += 50;
    body += `${caption(margin + 15, y + 13, 'Date')}${caption(410, y + 13, 'Domicile', 'end')}
      ${caption(560, y + 13, 'Score', 'middle')}${caption(710, y + 13, 'Visiteur')}${caption(width - margin - 16, y + 13, 'Résultat', 'end')}`;
    y += 23;
    if (!matches.length) body += text(margin + 16, y + 29, 'Aucune rencontre jouée.', 17, muted);
    for (const [index, match] of matches.entries()) {
      const home = club(match.homeClubId), away = club(match.awayClubId);
      const scoreKnown = matchHasScore(match), ownHome = match.homeClubId === own;
      const difference = (match.homeScore - match.awayScore) * (ownHome ? 1 : -1);
      const result = !scoreKnown ? ['À compléter', 'gray'] : difference > 0 ? ['Victoire', 'green'] : difference < 0 ? ['Défaite', 'red'] : ['Nul', 'blue'];
      const [fill, foreground] = colors[result[1]];
      body += `${rect(margin + 7, y, w - 14, rowHeight - 3, index % 2 ? '#fff' : '#f7f9fd', 7)}
        ${text(margin + 15, y + 27, match.date ? date(match.date) : '—', 15, muted, 650)}
        ${text(410, y + 27, fit(home?.name || 'Club', 24), 17, ink, 720, 'end')}
        ${picture(home?.logo, 422, y + 8, 26, 26, initials(home?.name))}
        ${rect(507, y + 6, 106, 31, '#edf3fc', 9)}
        ${text(560, y + 28, scoreKnown ? `${match.homeScore} – ${match.awayScore}` : '—', 19, ink, 850, 'middle')}
        ${picture(away?.logo, 672, y + 8, 26, 26, initials(away?.name))}
        ${text(710, y + 27, fit(away?.name || 'Club', 21), 17, ink, 720)}
        ${rect(width - margin - 113, y + 8, 105, 26, fill, 13)}
        ${text(width - margin - 60, y + 26, result[0], 13, foreground, 750, 'middle')}`;
      y += rowHeight;
    }
    if (!matches.length) y += rowHeight;
    y += 34;
  }
  const groups = [
    ['Gardien', 'Gardiens', 'green'], ['Défenseur', 'Défenseurs', 'blue'], ['Milieu', 'Milieux', 'violet'],
    ['Attaquant', 'Attaquants', 'red'], ['À définir', 'Postes à préciser', 'gray']
  ];
  const columns = [['Matchs', 557, 'blue'], ['Buts', 645, 'green'], ['Passes', 733, 'violet'],
    ['Jaunes', 821, 'amber'], ['Rouges', 909, 'red'], ['Blancs', 997, 'gray']];
  body += text(margin, y + 28, isClub ? 'Statistiques de l’effectif' : 'Bilan par poste', 25, ink, 800);
  y += 44;
  if (!players.length) {
    body += `${rect(margin, y, contentWidth, 62, '#fff')}${text(margin + 16, y + 37, 'Aucun joueur enregistré.', 17, muted)}`;
    y += 62;
  }
  for (const [category, title, color] of groups) {
    const list = players.filter(player => playerCategory(player) === category).sort((a, b) =>
      totals.get(b.id).goals - totals.get(a.id).goals || totals.get(b.id).assists - totals.get(a.id).assists ||
      label(a).localeCompare(label(b), 'fr'));
    if (!list.length) continue;
    const compactPlayers=!isClub, rowHeight = compactPlayers ? 41 : 49, [fill, foreground] = colors[color];
    body += `${rect(margin, y, contentWidth, (compactPlayers?70:86) + list.length * rowHeight, '#fff', 15)}
      ${rect(margin, y, contentWidth, compactPlayers?35:43, fill, 12)}${text(margin + 16, y + (compactPlayers?24:28), title, compactPlayers?17:20, foreground, 800)}
      ${caption(margin + 16, y + (compactPlayers?57:67), 'Joueur')}${columns.map(([heading, x, shade]) => text(x, y + (compactPlayers?57:67), heading, compactPlayers?12:14, colors[shade][1], 750, 'middle')).join('')}`;
    y += compactPlayers ? 65 : 75;
    for (const [index, player] of list.entries()) {
      const values = totals.get(player.id);
      const numbers = [values.matchesPlayed, values.goals, values.assists, values.yellowCards, values.redCards, values.whiteCards];
      body += `${rect(margin + 7, y, contentWidth - 14, rowHeight - 3, index % 2 ? '#fff' : '#f7f9fd', 7)}
        ${picture(player.photo, margin + 17, y + (compactPlayers?3:4), 33, compactPlayers?33:38, initials(label(player)), 'xMidYMin')}
        ${text(margin + 61, y + (compactPlayers?25:28), fit(label(player), 30), compactPlayers?14:17, ink, 750)}
        ${text(461, y + (compactPlayers?25:28), primaryPosition(player) || '—', compactPlayers?13:15, foreground, 800, 'middle')}
        ${columns.map(([, x, shade], i) => `${rect(x - 25, y + (compactPlayers?6:8), 50, compactPlayers?25:29, colors[shade][0], 8)}
          ${text(x, y + (compactPlayers?23:28), numbers[i], compactPlayers?14:16, colors[shade][1], 800, 'middle')}`).join('')}`;
      y += rowHeight;
    }
    y += 23;
  }
  const height = Math.max(640, y + 42);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${rect(0, 0, width, height, '#f3f6fb', 0)}${body}</svg>`;
}
