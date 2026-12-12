const content = document.getElementById('content');
const state = { players: [], clubs: [], matches: [], teams: [], formations: [], seasons: [], standings: [], settings: {} };
const fcbjPublicPlayerAssets = {
  'fcbj-florian-allapo': { photo:'img/joueurs/fcbj-florian-allapo.png', stats:{matchesPlayed:2,goals:0,assists:0,minutesPlayed:180,yellowCards:0,redCards:0} },
  'fcbj-ronan-jay': { photo:'img/joueurs/fcbj-ronan-jay.png', stats:{matchesPlayed:7,goals:0,assists:0,minutesPlayed:630,yellowCards:0,redCards:0} },
  'fcbj-houssame-dini-boinali': { photo:'img/joueurs/fcbj-houssame-dini-boinali.png', stats:{matchesPlayed:8,goals:1,assists:0,minutesPlayed:669,yellowCards:2,redCards:0} },
  'fcbj-mamadou-ndiaye': { photo:'img/joueurs/fcbj-mamadou-ndiaye.png', stats:{matchesPlayed:4,goals:0,assists:0,minutesPlayed:226,yellowCards:0,redCards:0} },
  'fcbj-hichem-khoutri': { photo:'img/joueurs/fcbj-hichem-khoutri.png', stats:{matchesPlayed:9,goals:1,assists:0,minutesPlayed:810,yellowCards:0,redCards:0} },
  'fcbj-marley-alijah-felix': { photo:'img/joueurs/fcbj-marley-alijah-felix.png', stats:{matchesPlayed:9,goals:1,assists:0,minutesPlayed:774,yellowCards:2,redCards:0} },
  'fcbj-engeda-romeyer': { photo:'img/joueurs/fcbj-engeda-romeyer.png', stats:{matchesPlayed:3,goals:0,assists:0,minutesPlayed:6,yellowCards:0,redCards:0} },
  'fcbj-felix-victor-anlong-nzouango-bikien': { photo:'img/joueurs/fcbj-felix-victor-anlong-nzouango-bikien.png', stats:{matchesPlayed:8,goals:0,assists:0,minutesPlayed:708,yellowCards:0,redCards:0} },
  'fcbj-noah-granjon': { photo:'img/joueurs/fcbj-noah-granjon.png', stats:{matchesPlayed:2,goals:0,assists:0,minutesPlayed:15,yellowCards:0,redCards:0} },
  'fcbj-enzo-balenga-nsombi': { photo:'img/joueurs/fcbj-enzo-balenga-nsombi.png', stats:{} },
  'fcbj-pape-sambou-sarr': { photo:'img/joueurs/fcbj-pape-sambou-sarr.png', stats:{} },
  'fcbj-ilan-carrafa': { photo:'img/joueurs/fcbj-ilan-carrafa.png', stats:{matchesPlayed:4,goals:0,assists:0,minutesPlayed:23,yellowCards:0,redCards:0} },
  'fcbj-adil-hitouss': { photo:'img/joueurs/fcbj-adil-hitouss.png', stats:{matchesPlayed:9,goals:1,assists:0,minutesPlayed:737,yellowCards:0,redCards:0} },
  'fcbj-dorian-samba-ndoudi': { photo:'img/joueurs/fcbj-dorian-samba-ndoudi.png', stats:{matchesPlayed:9,goals:3,assists:0,minutesPlayed:593,yellowCards:0,redCards:0} },
  'fcbj-yanis-mecheri': { photo:'img/joueurs/fcbj-yanis-mecheri.png', stats:{matchesPlayed:9,goals:3,assists:0,minutesPlayed:184,yellowCards:0,redCards:0} },
  'fcbj-jimmy-nirlo': { photo:'img/joueurs/fcbj-jimmy-nirlo.png', stats:{matchesPlayed:9,goals:0,assists:0,minutesPlayed:810,yellowCards:0,redCards:0} },
  'fcbj-erwan-norde': { photo:'img/joueurs/fcbj-erwan-norde.png', stats:{matchesPlayed:9,goals:2,assists:0,minutesPlayed:810,yellowCards:2,redCards:0} },
  'fcbj-ylan-etienne': { photo:'img/joueurs/fcbj-ylan-etienne.png', stats:{matchesPlayed:8,goals:3,assists:0,minutesPlayed:479,yellowCards:0,redCards:0} },
  'fcbj-naim-dhib': { photo:'img/joueurs/fcbj-naim-dhib.png', stats:{matchesPlayed:5,goals:0,assists:0,minutesPlayed:322,yellowCards:1,redCards:0} },
  'fcbj-matthieu-mainge': { photo:'img/joueurs/fcbj-matthieu-mainge.png', stats:{} },
  'fcbj-kelian-mersel': { photo:'img/joueurs/fcbj-kelian-mersel.png', stats:{} },
  'fcbj-livty-kpolo': { photo:'img/joueurs/fcbj-livty-kpolo.png', stats:{matchesPlayed:8,goals:4,assists:0,minutesPlayed:684,yellowCards:2,redCards:0} },
  'fcbj-moulaye-idrissa-ba': { photo:'img/joueurs/fcbj-moulaye-idrissa-ba.png', stats:{matchesPlayed:8,goals:0,assists:0,minutesPlayed:148,yellowCards:0,redCards:0} },
  'fcbj-pierre-kohser': { photo:'img/joueurs/fcbj-pierre-kohser.png', stats:{} }
};
const fcbjOfficialPlayerAssets = {
  'fcbj-florian-allapo':'img/joueurs/fcbj-official-fcbj-florian-allapo.jpg',
  'fcbj-ronan-jay':'img/joueurs/fcbj-official-fcbj-ronan-jay.jpg',
  'fcbj-houssame-dini-boinali':'img/joueurs/fcbj-official-fcbj-houssame-dini-boinali.jpg',
  'fcbj-mamadou-ndiaye':'img/joueurs/fcbj-official-fcbj-mamadou-ndiaye.jpg',
  'fcbj-felix-victor-anlong-nzouango-bikien':'img/joueurs/fcbj-official-fcbj-felix-victor-anlong-nzouango-bikien.jpg',
  'fcbj-hichem-khoutri':'img/joueurs/fcbj-official-fcbj-hichem-khoutri.jpg',
  'fcbj-engeda-romeyer':'img/joueurs/fcbj-official-fcbj-engeda-romeyer.jpg',
  'fcbj-jimmy-nirlo':'img/joueurs/fcbj-official-fcbj-jimmy-nirlo.jpg',
  'fcbj-erwan-norde':'img/joueurs/fcbj-official-fcbj-erwan-norde.jpg',
  'fcbj-ilan-carrafa':'img/joueurs/fcbj-official-fcbj-ilan-carrafa.jpg',
  'fcbj-marley-alijah-felix':'img/joueurs/fcbj-official-fcbj-marley-alijah-felix.jpg',
  'fcbj-dorian-samba-ndoudi':'img/joueurs/fcbj-official-fcbj-dorian-samba-ndoudi.jpg',
  'fcbj-yanis-mecheri':'img/joueurs/fcbj-official-fcbj-yanis-mecheri.jpg',
  'fcbj-naim-dhib':'img/joueurs/fcbj-official-fcbj-naim-dhib.jpg',
  'fcbj-adil-hitouss':'img/joueurs/fcbj-official-fcbj-adil-hitouss.jpg',
  'fcbj-livty-kpolo':'img/joueurs/fcbj-official-fcbj-livty-kpolo.jpg',
  'fcbj-moulaye-idrissa-ba':'img/joueurs/fcbj-official-fcbj-moulaye-idrissa-ba.jpg',
  'fcbj-ylan-etienne':'img/joueurs/fcbj-official-fcbj-ylan-etienne.jpg',
  'fcbj-noah-granjon':'img/joueurs/fcbj-official-fcbj-noah-granjon.jpg'
};
const manualLabels = { goals:'Buts', assists:'Passes décisives', matchesPlayed:'Matchs joués', wins:'Victoires', draws:'Nuls', losses:'Défaites', cleanSheets:'Clean sheets', goalsConceded:'Buts encaissés', keeperWon:'Duels gagnés', keeperLost:'Duels perdus', yellowCards:'Cartons jaunes', redCards:'Cartons rouges', whiteCards:'Cartons blancs' };
const titles = { overview:'TABLEAU DE BORD', players:'EFFECTIF JOUEURS', rating:'CARTES JOUEURS', clubs:'CLUBS & ÉQUIPES', matches:'RENCONTRES', facts:'FAITS DE MATCH', standings:'CLASSEMENT', stats:'STATISTIQUES', bestteam:'ÉQUIPE TYPE', formation:'FORMATION & COMPOSITION', studio:'STUDIO GRAPHIQUE', settings:'PARAMÈTRES' };
let page = 'overview', editing = null, view = { players:'grid', clubs:'grid' }, composition = { matchId:'', formation:'4-3-3', participantIds:[], positions:{} }, studioLayout = 'club', transferToken = '';
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const label = player => {
  const nickname = player?.nickname?.trim();
  const firstName = player?.firstName?.trim();
  const lastName = player?.lastName?.trim();
  if (nickname) return nickname;
  if (lastName && firstName) return `${lastName} ${firstName.charAt(0).toUpperCase()}.`;
  return lastName || firstName || 'Joueur';
};
const club = id => state.clubs.find(item => item.id === id);
const activeTeam = () => state.teams.find(item => item.id === state.settings.activeTeamId) || state.teams[0];
const ownClub = () => activeTeam()?.clubId || state.settings.mainClubId || 'club-fcbj';
const activeSeasonId = () => state.settings.activeSeasons?.[activeTeam()?.id] || '';
function activeSeasonName() {
  return state.seasons.find(item => item.teamId === activeTeam()?.id && item.id === activeSeasonId())?.name || 'Saison initiale';
}
const roster = () => state.players.filter(player => (!activeTeam() || playerBelongsToTeam(player,activeTeam().id)) && playerSeasonForTeam(player,activeTeam()?.id) === activeSeasonId()).sort((a,b) => positions.indexOf(primaryPosition(a))-positions.indexOf(primaryPosition(b)) || label(a).localeCompare(label(b),'fr'));
// Les anciennes rencontres peuvent ne pas avoir de seasonId. Elles restent
// rattachées à l'équipe active et ne doivent pas disparaître lorsqu'une saison
// est choisie dans la barre supérieure.
const matchBelongsToActiveSeason = match => {
  const season = activeSeasonId();
  return !season || !match.seasonId || match.seasonId === season;
};
const calendarOrder = (a,b) => {
  const aUpcoming = a.status !== 'played', bUpcoming = b.status !== 'played';
  if (aUpcoming !== bUpcoming) return aUpcoming ? -1 : 1;
  const aDate = `${a.date || '9999-12-31'}T${a.time || '23:59'}`;
  const bDate = `${b.date || '9999-12-31'}T${b.time || '23:59'}`;
  return aUpcoming ? aDate.localeCompare(bDate) : bDate.localeCompare(aDate);
};
const fixtures = () => {
  const season = activeSeasonId();
  return state.matches.filter(match => {
    const sameClub = match.homeClubId === ownClub() || match.awayClubId === ownClub();
    const sameTeam = !match.teamId || match.teamId === activeTeam()?.id;
    const sameSeason = matchBelongsToActiveSeason(match);
    return sameClub && sameTeam && sameSeason;
  });
};
const imageUrl = value => typeof value === 'string' && (/^data:image\//.test(value) || /^img\/(club|joueurs|application)\/[\w.-]+\.(png|jpe?g|webp)$/i.test(value)) ? (/^data:/.test(value) ? value : `../${value}`) : '';
const photo = (url, name, cls='player-avatar') => imageUrl(url) ? `<img class="${cls}" src="${esc(imageUrl(url))}" alt="">` : `<span class="${cls} logo-fallback">${esc((name || '?').slice(0,2).toUpperCase())}</span>`;
const logo = (item, cls='table-logo') => photo(item?.logo, item?.shortName || item?.name || 'FC', cls);
const date = value => value ? new Date(`${value}T12:00:00`).toLocaleDateString('fr-FR') : 'Date à définir';
function message(text) { const el=document.createElement('div'); el.className='toast-msg'; el.textContent=text; document.getElementById('toast-region').append(el); setTimeout(()=>el.remove(),4000); }
async function save(key, records) { await window.stadium.write(key, records); state[key]=records; }
let pendingMatchWrite = Promise.resolve();
function changeMatches(change) {
  const write = pendingMatchWrite.then(async () => {
    const before = new Map(state.matches.map(item => [item.id, item]));
    const after = new Map(change(state.matches).map(item => [item.id, item]));
    const changes = [...new Set([...before.keys(), ...after.keys()])]
      .filter(id => JSON.stringify(before.get(id)) !== JSON.stringify(after.get(id)))
      .map(id => ({ id, before: before.get(id), after: after.get(id) }));
    if (changes.length) state.matches = await window.stadium.patchMatches(changes);
  });
  pendingMatchWrite = write.catch(() => {});
  return write;
}
let sharedDataReady = false;
window.stadium.onDataChanged(({ collection, records }) => {
  state[collection] = collection === 'settings' ? (records[0] || {}) : records;
  if (!sharedDataReady || document.body.classList.contains('modal-open')) return;
  if (page === 'facts' && collection === 'matches') factsRefreshFromShared();
  else render();
});
function stats() {
  const teamId = activeTeam()?.id;
  const players = new Map(roster().map(player => [player.id, player]));
  const baselines = new Map([...players].map(([id, player]) => [id, playerStatBaseline(player, teamId)]));
  const result = new Map([...baselines].map(([id, baseline]) => [id,
    Object.fromEntries(Object.keys(manualLabels).map(key => [key, Number(baseline.values[key]) || 0]))]));
  for (const match of fixtures().filter(matchCountsForPlayers)) {
    const own=match.homeClubId===ownClub()?match.homeScore:match.awayScore, other=match.homeClubId===ownClub()?match.awayScore:match.homeScore;
    const timePlayed = livePlayingTime(match, ownClub());
    for (const [id, metrics] of matchPlayerMetrics(match)) {
      const totals = result.get(id);
      if (!totals) continue;
      const { values, throughDate } = baselines.get(id);
      const covered = throughDate && match.date && match.date <= throughDate;
      const add = (key, value) => {
        if (covered && values[key] != null && values[key] !== '') return;
        totals[key] = (totals[key] || 0) + value;
      };
      if (!timePlayed || timePlayed.has(id)) {
        add('matchesPlayed', 1);
        add(own > other ? 'wins' : own < other ? 'losses' : 'draws', 1);
        if (isGoalkeeper(players.get(id))) {
          add('goalsConceded', other);
          if (other === 0) add('cleanSheets', 1);
        }
      }
      if (timePlayed?.has(id)) add('secondsPlayed', timePlayed.get(id));
      for (const [key, count] of Object.entries(metrics)) add(key, count);
      if (Object.hasOwn(metrics, 'coachAdjustment')) totals.coachMatches = (totals.coachMatches || 0) + 1;
    }
  }
  return result;
}
function header(title,desc,action=''){return `<div class="page-head"><div><div class="overline">SR1 FOOT · ${esc(activeTeam()?.name||'CLUB')} · ${esc(activeSeasonName())}</div><h1>${title}</h1><p>${desc}</p></div>${action}</div>`;}
function modal(title,body){ document.body.classList.add('modal-open'); const kind=body.includes('match-form')?' match-modal':body.includes('player-form')?' player-modal':'';content.insertAdjacentHTML('beforeend',`<div class="modal-backdrop fade show stadium-modal-backdrop" data-close></div><div class="modal fade show stadium-modal${kind}" role="dialog" aria-modal="true" style="display:block"><div class="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-xl"><div class="modal-content"><div class="modal-header"><div class="modal-heading"><span class="modal-heading-icon" aria-hidden="true">${body.includes("player-form")?"♙":body.includes("club-form")?"♜":body.includes("match-form")?"⚽":"✦"}</span><div><span class="modal-kicker">SR1 FOOT · GESTION DU CLUB</span><h2>${esc(title)}</h2></div></div><button class="modal-x" data-close>×</button></div><div class="modal-body">${body}</div></div></div></div>`); }
function closeModal(){content.querySelectorAll('[data-preview-image]').forEach(img=>{if(img.dataset.objectUrl)URL.revokeObjectURL(img.dataset.objectUrl)});content.querySelectorAll('.stadium-modal,.stadium-modal-backdrop').forEach(e=>e.remove());document.body.classList.remove('modal-open');editing=null;}
function field(name,title,value='',type='text',extra=''){return `<div class="field"><label>${title}</label><input name="${name}" type="${type}" value="${esc(value)}" ${extra}></div>`;}
function select(name,title,choices,value=''){return `<div class="field"><label>${title}</label><select name="${name}"><option value="">Choisir</option>${choices.map(([id,text])=>`<option value="${esc(id)}" ${id===value?'selected':''}>${esc(text)}</option>`).join('')}</select></div>`;}

const matchCompetitions = new Map([
  ['Championnat', { kind: 'league', icon: '▤' }],
  ['Coupe de France', { kind: 'french-cup', icon: '' }],
  ['Ligue des champions', { kind: 'champions', icon: '✦' }],
  ['Ligue Europa', { kind: 'europa', icon: '◆' }],
  ['Ligue Conférence', { kind: 'conference', icon: '▲' }],
  ['Amicale', { kind: 'friendly', icon: '⚽' }],
  ['Tournoi', { kind: 'tournament', icon: '🎖️' }],
  ['Coupe', { kind: 'cup', icon: '🏆', label: 'Coupe à préciser' }],
]);

function matchCompetitionName(value) {
  const name = String(value ?? '').trim();
  if (/^(?:uefa )?europa league$/i.test(name)) return 'Ligue Europa';
  if (/^(?:uefa )?champions league$/i.test(name)) return 'Ligue des champions';
  return [...matchCompetitions.keys()].find(label => label.toLowerCase() === name.toLowerCase()) || name;
}

function matchCompetitionField(value) {
  const names = new Set([...matchCompetitions.keys()].filter(name => name !== 'Coupe'));
  for (const match of fixtures()) {
    const name = matchCompetitionName(match.competition);
    if (name && name !== 'Coupe') names.add(name);
  }
  return `<div class="field"><label for="match-competition">Nom de la compétition</label><input id="match-competition" name="competition" list="match-competition-options" value="${esc(matchCompetitionName(value))}" placeholder="Ex. Coupe de France"><datalist id="match-competition-options">${[...names].map(name => `<option value="${esc(name)}"></option>`).join('')}</datalist></div>`;
}

function matchCompetitionBadge(value) {
  const name = matchCompetitionName(value);
  const { kind, icon, label = name || 'À renseigner' } = matchCompetitions.get(name) || {
    kind: 'other', icon: '◇',
  };
  return `<span class="competition-pill ${kind}"><i aria-hidden="true">${icon}</i>${esc(label)}</span>`;
}
const clubOptions=()=>state.clubs.map(c=>[c.id,c.name]);
function imageField(name,title,value=''){const url=imageUrl(value);return `<div class="field full image-upload-field"><div class="image-upload-preview"><img data-preview-image data-original-src="${esc(url)}" alt="Aperçu ${esc(title.toLowerCase())}" ${url?`src="${esc(url)}"`:'hidden'}><span data-preview-placeholder ${url?'hidden':''} aria-hidden="true">▧</span></div><div class="image-upload-content"><label>${title}</label><input name="${name}" type="file" accept="image/png,image/jpeg,image/webp" data-image-input><small>L’image actuelle est conservée si aucun fichier n’est choisi.</small></div></div>`;}
function formWrap(id,fields){return `<form id="${id}" class="form-card ${id}"><div class="form-grid">${fields}</div><div class="form-actions"><button type="button" class="btn-secondary" data-close>Annuler</button><button class="btn-primary" type="submit">✓ &nbsp; Enregistrer</button></div></form>`;}
function dashboard(){const t=stats(), next=fixtures().find(m=>m.id===state.settings.featuredMatchId)||fixtures().filter(m=>m.status!=='played').sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999'))[0];return `${header('Tableau de <span>bord.</span>','Toute la vie de ton club, au même endroit.')}<section class="panel panel-pad"><div class="panel-heading"><h2>Équipe active</h2><button class="btn-primary" data-new="team">＋ AJOUTER UNE ÉQUIPE</button></div><div class="team-switcher-list">${state.teams.map(t=>`<button class="team-switch-card ${t.id===activeTeam()?.id?'active':''}" data-team="${esc(t.id)}">${logo(club(t.clubId),'team-switch-logo')}<span><b>${esc(t.name)}</b><small>${esc(club(t.clubId)?.name||'')}</small></span><i>${t.id===activeTeam()?.id?'CHARGÉE':'CHARGER'}</i></button>`).join('')}</div></section>${state.settings.showNextMatch!==false?`<section class="score-hero"><div class="match-meta">${esc(next?.competition||'PROCHAIN MATCH')} · ${date(next?.date)} ${esc(next?.time||'')}</div><div class="match-center"><div class="team-side">${logo(club(next?.homeClubId),'team-crest')}<b>${esc(club(next?.homeClubId)?.name||'Domicile')}</b></div><div class="score">— : —</div><div class="team-side">${logo(club(next?.awayClubId),'team-crest')}<b>${esc(club(next?.awayClubId)?.name||'Visiteur')}</b></div></div></section>`:''}<div class="metric-row"><article class="metric-card"><span class="metric-label">JOUEURS</span><b>${roster().length}</b></article><article class="metric-card"><span class="metric-label">RENCONTRES</span><b>${fixtures().length}</b></article><article class="metric-card"><span class="metric-label">CLUBS</span><b>${state.clubs.length}</b></article></div><section class="panel panel-pad"><div class="panel-heading"><h2>Effectif par poste</h2><button class="panel-link" data-go="players">GÉRER ↗</button></div>${[...positions,'À définir'].map(pos=>{const group=roster().filter(p=>(p.position||'À définir')===pos);return group.length?`<section class="position-roster"><h3>${pos}</h3><div class="position-roster-grid">${group.map(p=>`<article class="roster-player dashboard-player-card">${photo(p.photo,label(p),'roster-avatar')}<b>${esc(label(p))}</b></article>`).join('')}</div></section>`:''}).join('')}</section>`;}
function playerForm(p={}){const team=activeTeam(),playerClub=club(p.clubId||team?.clubId),clubTeamList=teamsForClub(playerClub?.id),selectedTeams=new Set(playerTeamIds(p).length?playerTeamIds(p):[team?.id].filter(Boolean)),baseline=playerStatBaseline(p,team?.id),teamStats=baseline.values,manual=Object.entries(manualLabels).map(([k,v])=>field(`manual_${k}`,v,teamStats?.[k]??'','number','min="0"')).join(''),primary=primaryPosition(p),secondary=new Set(secondaryPositions(p)),playerState=p.availabilityByTeam?.[team?.id]||{status:'available',note:'',since:''};return formWrap('player-form',`${field('firstName','Prénom',p.firstName)}${field('lastName','Nom',p.lastName)}${field('nickname','Pseudo',p.nickname)}${field('number','Numéro',p.number,'number','min="1" max="99"')}<div class="field full player-team-membership"><div class="player-club-identity">${logo(playerClub,'table-logo')}<div><small>CLUB DU JOUEUR</small><b>${esc(playerClub?.name||'Club à définir')}</b></div></div><div class="player-team-options">${clubTeamList.map(item=>`<label class="player-team-choice"><input type="checkbox" name="playerTeam" value="${esc(item.id)}" ${selectedTeams.has(item.id)?'checked':''}><span><b>${esc(item.name)}</b><small>${esc(teamDescription(item))}</small></span></label>`).join('')}</div><small>Le joueur peut être disponible dans plusieurs équipes de ce club.</small></div>${select('position','Poste principal',footballPositions.map(x=>[x.code,`${x.code} · ${x.label}`]),primary)}<fieldset class="field full football-secondary-field"><legend>Postes secondaires <small>Facultatif</small></legend><div class="football-position-options">${footballPositions.map(x=>`<label class="football-position-choice ${x.category.toLowerCase().replace('é','e')} "><input type="checkbox" name="secondaryPosition" value="${x.code}" ${secondary.has(x.code)?'checked':''}><b>${x.code}</b><span>${x.label}</span></label>`).join('')}</div></fieldset>${field('birthDate','Date de naissance',p.birthDate,'date')}${select('foot','Pied fort',['Droit','Gauche','Ambidextre'].map(x=>[x,x]),p.foot)}${imageField('photo','Photo du joueur',p.photo)}<div class="field full form-disclosure"><div class="form-section-heading"><span class="form-section-icon">▥</span><span><b>Statistiques de départ · ${esc(team?.name||'équipe active')}</b><small>Propres à cette équipe</small></span></div><p>Saisis le bilan acquis avant le suivi dans SR1 Foot. Il sera ajouté aux statistiques des rencontres. Si ce bilan inclut des matchs déjà saisis, indique la date du dernier match inclus.</p><div class="manual-stats-grid">${field('manualThroughDate','Dernier jour déjà inclus',baseline.throughDate,'date')}${manual}</div></div>${typeof ratingPlayerCoachFields==='function'?ratingPlayerCoachFields(p,team):''}<div class="field full form-disclosure"><div class="form-section-heading"><span class="form-section-icon violet">✎</span><span><b>Notes</b><small>Informations facultatives</small></span></div><textarea name="notes">${esc(p.notes)}</textarea></div>`);}
function clubForm(c={}){return formWrap('club-form',`${field('name','Nom du club *',c.name,'text','required')}${field('shortName','Sigle',c.shortName)}${field('city','Ville',c.city)}${field('stadium','Stade',c.stadium)}${field('capacity','Capacité',c.capacity,'number','min="0"')}<fieldset class="field surface-options"><legend>Type de terrain</legend>${['Gazon naturel','Gazon synthétique','Hybride','Autre'].map(x=>`<label class="surface-choice"><input type="checkbox" name="surface" value="${x}" ${(c.surface||'').includes(x)?'checked':''}> ${x}</label>`).join('')}</fieldset>${imageField('logo','Logo du club',c.logo)}<div class="field full form-disclosure"><div class="form-section-heading"><span class="form-section-icon violet">✎</span><span><b>Notes</b><small>Informations facultatives</small></span></div><textarea name="notes">${esc(c.notes)}</textarea></div>`);}
function listPage(type){const isPlayer=type==='players',items=isPlayer?roster():state.clubs,t=stats();return `${header(isPlayer?'Profils <span>joueurs.</span>':'Fiches <span>clubs.</span>','Consulte et modifie les fiches.',`<button class="btn-primary" data-new="${isPlayer?'player':'club'}">＋ ${isPlayer?'NOUVEAU JOUEUR':'NOUVEAU CLUB'}</button>`)}<section class="panel list-panel"><div class="list-title"><h2>${isPlayer?'Joueurs enregistrés':'Répertoire des clubs'}</h2><div class="view-toggle"><button class="view-btn" data-view="${type}:grid">Grille</button><button class="view-btn" data-view="${type}:list">Liste</button></div></div>${view[type]==='grid'?`<div class="entity-grid ${isPlayer?'football-roster-grid':'club-grid'}">${items.map(p=>`<article class="entity-card"><div class="entity-card-top">${isPlayer?photo(p.photo,label(p),'entity-photo'):logo(p,'entity-photo club-photo')}</div><h3>${esc(isPlayer?label(p):p.name)}</h3><p>${esc(isPlayer?p.position||'Poste à définir':p.city||'Ville non renseignée')}</p>${isPlayer?`<p>${t.get(p.id)?.goals||0} buts · ${t.get(p.id)?.assists||0} passes</p>`:`<p>${esc(p.stadium||'Stade non renseigné')}</p>`}<div class="table-actions"><button class="action-edit" data-edit="${isPlayer?'player':'club'}:${esc(p.id)}">MODIFIER</button><button class="action-delete" data-delete="${type}:${esc(p.id)}">SUPPRIMER</button></div></article>`).join('')}</div>`:`<div class="table-responsive"><table class="data-table"><thead><tr><th>${isPlayer?'JOUEUR':'CLUB'}</th><th>${isPlayer?'POSTE':'STADE'}</th><th>ACTIONS</th></tr></thead><tbody>${items.map(p=>`<tr><td class="player-name">${isPlayer?photo(p.photo,label(p)):logo(p)}<b>${esc(isPlayer?label(p):p.name)}</b></td><td>${esc(isPlayer?p.position||'—':p.stadium||'—')}</td><td><button class="action-edit" data-edit="${isPlayer?'player':'club'}:${esc(p.id)}">MODIFIER</button> <button class="action-delete" data-delete="${type}:${esc(p.id)}">SUPPRIMER</button></td></tr>`).join('')}</tbody></table></div>`}</section>`;}
function matchForm(m={}){const selected=new Set(m.participantIds||[]);return formWrap('match-form',`${select('homeClubId','Club domicile *',clubOptions(),m.homeClubId)}${select('awayClubId','Club visiteur *',clubOptions(),m.awayClubId)}${matchCompetitionField(m.competition)}${select('status','État',[['planned','À venir'],['played','Déjà jouée'],['forfeit-home','Forfait domicile'],['forfeit-away','Forfait visiteur']],m.forfeitSide ? 'forfeit-'+m.forfeitSide : statusWithFinalScore(m))}${field('date','Date',m.date,'date')}${field('time','Heure',m.time||'21:00','time')}${field('homeScore','Score final domicile',m.homeScore??'','number','min="0"')}${field('awayScore','Score final visiteur',m.awayScore??'','number','min="0"')}${field('venue','Stade / lieu',m.venue)}<fieldset class="field surface-options"><legend>Type de terrain</legend>${['Gazon naturel','Gazon synthétique','Hybride','Autre'].map(x=>`<label><input type="checkbox" name="surface" value="${x}" ${(m.surface||'').includes(x)?'checked':''}> ${x}</label>`).join('')}</fieldset><div class="field full participation-block"><h3>Joueurs ayant participé</h3><div class="participant-options">${roster().map(p=>`<label class="participant-option"><input type="checkbox" name="participant" value="${esc(p.id)}" ${selected.has(p.id)?'checked':''}> ${esc(label(p))} · ${esc(p.position||'')}</label>`).join('')}</div></div><div class="field full"><label>Notes</label><textarea name="notes">${esc(m.notes)}</textarea></div>`);}
function matchesPage(){const ordered=fixtures().slice().sort(calendarOrder);return `${header('Les <span>rencontres.</span>','Calendrier et résultats de l’équipe.', '<button class="btn-primary" data-new="match">＋ NOUVELLE RENCONTRE</button>')}<section class="panel list-panel"><h2>Calendrier des rencontres</h2><div class="table-responsive"><table class="data-table match-calendar-table"><thead><tr><th>DATE</th><th>DOMICILE</th><th>VISITEUR</th><th>COMPÉTITION</th><th>STADE</th><th>RÉSULTAT / ÉTAT</th><th>ACTIONS</th></tr></thead><tbody>${ordered.map(m=>{const a=club(m.homeClubId),b=club(m.awayClubId),scored=Number.isInteger(m.homeScore)&&Number.isInteger(m.awayScore),own=m.homeClubId===ownClub()?m.homeScore:m.awayScore,other=m.homeClubId===ownClub()?m.awayScore:m.homeScore,kind=m.status!=='played'?'upcoming':!scored?'unscored':own>other?'won':own<other?'lost':'draw';return `<tr class="match-result-row ${kind}"><td>${date(m.date)}<small class="table-sub">${esc(m.time)}</small></td><td class="fixture-club-cell">${logo(a)}<b>${esc(a?.name||'Club')}</b></td><td class="fixture-club-cell">${logo(b)}<b>${esc(b?.name||'Club')}</b></td><td>${matchCompetitionBadge(m.competition)}</td><td>${esc(m.venue||'—')}</td><td><span class="fixture-status ${kind}">${matchForfeitLabel(m) ? `${matchForfeitLabel(m)}${scored ? ` · ${m.homeScore} – ${m.awayScore}` : ''}` : scored ? `${m.homeScore} – ${m.awayScore}` : m.status==='played' ? 'SCORE À SAISIR' : 'À VENIR'}</span></td><td><button class="action-edit" data-match-facts="${esc(m.id)}">FAITS DE MATCH</button> <button class="action-edit" data-edit="match:${esc(m.id)}">MODIFIER</button> <button class="action-delete" data-delete="matches:${esc(m.id)}">SUPPRIMER</button></td></tr>`}).join('')}</tbody></table></div></section>`;}
function statsPage(){const totals=stats();const table=(people,keeper)=>`<section class="panel stats-table-panel"><h2>${keeper?'🧤 Gardiens':'⚽ Joueurs'}</h2><div class="table-responsive"><table class="data-table"><thead><tr><th>JOUEUR</th><th>MATCHS</th>${keeper?'<th>CLEAN SHEETS</th><th>DUELS +</th><th>DUELS −</th>':'<th>BUTS</th><th>PASSES</th>'}<th>VICTOIRES %</th><th>DÉFAITES %</th><th>🟨</th><th>🟥</th><th>⬜</th></tr></thead><tbody>${people.map(p=>{const s=totals.get(p.id),n=s.wins+s.losses+s.draws;return `<tr><td class="player-name">${photo(p.photo,label(p),'stats-player-photo')}<b>${esc(label(p))}</b></td><td>${s.matchesPlayed}</td>${keeper?`<td>${s.cleanSheets}</td><td>${s.keeperWon}</td><td>${s.keeperLost}</td>`:`<td>${s.goals}</td><td>${s.assists}</td>`}<td>${n?Math.round(s.wins/n*100):0}%</td><td>${n?Math.round(s.losses/n*100):0}%</td><td>${s.yellowCards}</td><td>${s.redCards}</td><td>${s.whiteCards}</td></tr>`}).join('')}</tbody></table></div></section>`;return `${header('Statistiques <span>du club.</span>','Résultats et performances de l’équipe.')}<div class="stats-page-layout"><section class="panel stats-matches-panel"><h2>Matchs joués</h2>${fixtures().filter(m=>m.status==='played').map(m=>`<div class="mockrow fixture-row">${logo(club(m.homeClubId))} ${esc(club(m.homeClubId)?.name)} <b>${m.homeScore??'—'} – ${m.awayScore??'—'}</b> ${esc(club(m.awayClubId)?.name)} ${logo(club(m.awayClubId))}</div>`).join('')}</section><div class="stats-tables-column">${table(roster().filter(p=>p.position==='Gardien'),true)}${table(roster().filter(p=>p.position!=='Gardien').sort((a,b)=>totals.get(b.id).goals-totals.get(a.id).goals||totals.get(b.id).assists-totals.get(a.id).assists),false)}</div></div>`;}

function formationPage(){const selected=new Set(composition.participantIds);return `<section class="formation-page"><header class="formation-toolbar">${select('composition-match','Rencontre',fixtures().map(m=>[m.id,`${club(m.homeClubId)?.name||'Club'} – ${club(m.awayClubId)?.name||'Club'} · ${date(m.date)}`]),composition.matchId)}${select('formation-choice','Formation',['4-3-3','4-4-2','4-2-3-1','3-5-2','5-3-2'].map(x=>[x,x]),composition.formation)}<button class="btn-primary" data-save-composition>💾 ENREGISTRER</button></header><div class="formation-editor"><section class="formation-field-wrap"><div id="formation-pitch" class="football-pitch"><svg class="pitch-lines" viewBox="0 0 680 1000" preserveAspectRatio="none"><rect x="15" y="15" width="650" height="970"/><path d="M15 500H665M92 15V180H588V15M92 985V820H588V985M235 15V78H445V15M235 985V922H445V985"/><circle cx="340" cy="500" r="104"/><path d="M250 180Q340 260 430 180M250 820Q340 740 430 820"/></svg>${roster().filter(p=>selected.has(p.id)).map((p,i)=>{const pos=composition.positions?.[p.id]||{x:20+i%4*20,y:20+Math.floor(i/4)*20};return `<article class="formation-card on-pitch ${p.position==='Gardien'?'gk':p.position==='Défenseur'?'def':p.position==='Milieu'?'mid':'att'}" draggable="true" data-drag-player="${esc(p.id)}" style="left:${Number(pos.x)}%;top:${Number(pos.y)}%">${photo(p.photo,label(p),'formation-card-placeholder')}<strong>${esc(label(p))}</strong></article>`}).join('')}</div></section><aside class="formation-roster-panel"><div class="formation-roster-heading"><strong>Joueurs participants · ${selected.size}</strong></div><div class="formation-roster-grid">${roster().map(p=>`<button class="formation-roster-player ${selected.has(p.id)?'selected':''}" draggable="true" data-drag-player="${esc(p.id)}" data-toggle-player="${esc(p.id)}">${photo(p.photo,label(p))}<span><strong>${esc(label(p))}</strong><small>${esc(p.position||'Poste à définir')}</small></span></button>`).join('')}</div></aside></div></section>`;}
function settingsPage(){
  return `${header('Paramètres <span>de l’application.</span>','Affichage, sauvegardes et aide.')}
    <div class="settings-maintenance-layout">
      <section class="panel panel-pad settings-display" aria-labelledby="settings-display-title">
        <div>
          <h2 id="settings-display-title">Affichage</h2>
          <p>Logos et match à la une du tableau de bord.</p>
        </div>
        <button type="button" class="btn-secondary" data-new="settings">Modifier l’affichage</button>
      </section>
      <section class="settings-data" aria-labelledby="settings-data-title">${backupPanel()}</section>
      <div class="settings-help-layout">
        <section class="panel panel-pad" aria-labelledby="app-guide-title">
          <div class="panel-heading"><h2 id="app-guide-title">Mode d’emploi</h2></div>
          <details>
            <summary>Choisir une équipe et une rencontre</summary>
            <p>Choisissez le club et l’équipe en haut de la fenêtre. Ouvrez ensuite <b>Rencontre</b> pour changer le match actif. Les deux écussons indiquent les clubs domicile et visiteur, dans cet ordre. La sélection du match est partagée avec les faits de match, la formation et le Studio graphique.</p>
          </details>
          <details>
            <summary>Préparer et saisir un match</summary>
            <p>Créez la rencontre dans <b>Rencontres</b>, puis ouvrez <b>Formation</b> pour préparer les titulaires et les remplaçants. Dans <b>Faits de match</b>, démarrez le chronomètre pour saisir les actions en direct ou complétez la chronologie après le match. Enregistrez le score officiel dans <b>Rencontres</b>.</p>
          </details>
          <details>
            <summary>Sauvegarder et installer une mise à jour</summary>
            <p>Dans <b>Paramètres</b>, cliquez sur <b>Sauvegarder maintenant</b>, puis fermez SR1 Foot. Téléchargez l’archive Windows de la nouvelle version depuis les releases GitHub. Décompressez-la dans un nouveau dossier, lancez <b>installer.bat</b> puis <b>demarrer.bat</b>. Restaurez votre sauvegarde depuis <b>Importer un transfert</b>.</p>
          </details>
        </section>
        <section class="panel settings-page-card legal-card"><span>⚖</span><div><small>INFORMATIONS LÉGALES</small><h2>SR1 Foot</h2><p>Auteur : Philippe Mourier</p><p>Code et créations originales sous CC BY-NC 4.0.</p><p class="legal-note">Application locale de gestion sportive.</p></div></section>
      </div>
    </div>`;
}
function settingsForm(){return formWrap('settings-form',`${imageField('headerLogo','Logo d’en-tête',state.settings.headerLogo)}${imageField('clubLogo','Logo du club',state.settings.clubLogo)}<div class="field full"><label><input type="checkbox" name="showNextMatch" ${state.settings.showNextMatch!==false?'checked':''}> Afficher le prochain match</label></div>${select('featuredMatchId','Match à mettre en avant',fixtures().map(m=>[m.id,`${club(m.homeClubId)?.name||'Club'} – ${club(m.awayClubId)?.name||'Club'}`]),state.settings.featuredMatchId)}`);}
function studioPage(){const options=[['club','Statistiques du club'],['results','Résultats des matchs'],['players','Classement des joueurs'],['formation','Composition d’équipe']];return `${header('Studio <span>graphique.</span>','Prépare une affiche à imprimer ou enregistrer.')}<div class="studio-workspace"><aside class="panel studio-library"><h2>Modèles disponibles</h2>${options.map(([id,text])=>`<button class="studio-template ${studioLayout===id?'selected':''}" data-studio="${id}">${text}</button>`).join('')}${state.formations.filter(f=>f.teamId===activeTeam()?.id).map(f=>`<button class="studio-template" data-load-formation="${esc(f.id)}">📋 ${esc(f.title||'Composition')}</button>`).join('')}</aside><section class="studio-preview-column"><div class="studio-toolbar"><h2>Aperçu</h2><button class="btn-secondary" data-print>🖨 IMPRIMER</button><button class="btn-primary" data-pdf>📄 CRÉER UN PDF</button></div><div class="studio-preview-shell"><div class="studio-artboard panel panel-pad" id="studio-artboard">${studioLayout==='formation'?formationPreview():studioLayout==='results'?matchesPage():studioLayout==='players'?statsPage():`${statsPage()}`}</div></div></section></div>`;}
function formationPreview(){const m=state.matches.find(x=>x.id===composition.matchId);return `<h2>Composition · ${esc(club(m?.homeClubId)?.name||'Club')} – ${esc(club(m?.awayClubId)?.name||'Club')}</h2><div class="formation-editor"><div class="football-pitch" style="height:700px">${roster().filter(p=>composition.participantIds.includes(p.id)).map((p,i)=>{const pos=composition.positions?.[p.id]||{x:20+i%4*20,y:20+Math.floor(i/4)*20};return `<article class="formation-card on-pitch" style="left:${Number(pos.x)}%;top:${Number(pos.y)}%">${photo(p.photo,label(p),'formation-card-placeholder')}<strong>${esc(label(p))}</strong></article>`}).join('')}</div><div><h3>Joueurs participants</h3>${roster().filter(p=>composition.participantIds.includes(p.id)).map(p=>`<p>${esc(label(p))} · ${esc(p.position||'')}</p>`).join('')}</div></div>`;}
function render(){appPrepareMatch();branding();document.getElementById('crumb-title').textContent=titles[page];document.querySelectorAll('.nav-item').forEach(el=>el.classList.toggle('active',el.dataset.page===page));document.getElementById('player-nav-count').textContent=roster().length;document.getElementById('match-nav-count').textContent=fixtures().length;document.getElementById('club-nav-count').textContent=state.teams.length;const renderers={overview:dashboardOverview,players:playersOverview,rating:()=>ratingCardsPage(),clubs:clubTeamPage,matches:matchesPage,facts:factsPage,standings:standingsPage,stats:statsOverview,bestteam:bestTeamPage,formation:formationEditor,studio:studioEditor,settings:settingsPage};content.innerHTML=(renderers[page]||dashboardOverview)();if(page==='facts'&&factsView==='live'&&window.sr1Fdm){const container=content.querySelector('.facts-live-mount');if(container)window.sr1Fdm.mount({container,data:state,teamId:activeTeam()?.id||'',matchId:factsMatchId,onMatches:records=>{state.matches=records;},onMatch:factsSelectMatch});}}
async function fileImage(input,category,old){const file=input?.files?.[0];if(!file)return old||'';if(file.size>2*1024*1024)throw Error('L’image doit faire 2 Mo maximum.');const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)});return window.stadium.saveImage(category,data);}
document.querySelectorAll('.nav-item').forEach(el=>el.addEventListener('click',()=>{page=el.dataset.page;render()}));
document.querySelector('.brand').addEventListener('click',e=>{e.preventDefault();page='overview';render()});
document.getElementById('quit-app')?.addEventListener('click',()=>window.stadium.quitApp());
content.addEventListener('click',async e=>{try{const button=e.target.closest('button,[data-close],[data-team]');if(!button)return;if(button.hasAttribute('data-close'))return closeModal();if(button.hasAttribute('data-structure-reset')){Object.assign(clubTeamFilters,{search:'',category:'',level:'',format:'',sort:'club'});return render()}if(button.hasAttribute('data-delete-team')){const id=button.dataset.deleteTeam,linked=state.players.some(player=>playerBelongsToTeam(player,id))||state.matches.some(match=>match.teamId===id)||state.formations.some(item=>item.teamId===id)||state.seasons.some(item=>item.teamId===id);if(linked){message('Cette équipe possède encore des joueurs, rencontres, saisons ou compositions.');return}if(confirm('Supprimer cette équipe ?')){const remaining=state.teams.filter(team=>team.id!==id);await save('teams',remaining);if(state.settings.activeTeamId===id){state.settings.activeTeamId=remaining[0]?.id||'';state.settings.mainClubId=remaining[0]?.clubId||'';await window.stadium.write('settings',[state.settings])}render()}return}if(button.hasAttribute('data-edit-team')){editing=button.dataset.editTeam;const team=state.teams.find(item=>item.id===editing);if(team)modal('Modifier l’équipe',teamForm(team));return}if(button.dataset.go){page=button.dataset.go;return render()}if(button.dataset.team){state.settings.activeTeamId=button.dataset.team;state.settings.mainClubId=activeTeam()?.clubId||state.settings.mainClubId;await window.stadium.write('settings',[state.settings]);branding();return render()}if(button.dataset.view){const [type,value]=button.dataset.view.split(':');view[type]=value;return render()}if(button.dataset.new){editing=null;const type=button.dataset.new;if(type==='player')modal('Nouveau joueur',playerForm());if(type==='club')modal('Nouveau club',clubForm());if(type==='match')modal('Nouvelle rencontre',matchForm());if(type==='settings')modal('Paramètres',settingsForm());if(type==='team')modal('Nouvelle équipe',teamForm({clubId:button.dataset.clubId||activeTeam()?.clubId}));return}if(button.dataset.edit){const [type,id]=button.dataset.edit.split(':');editing=id;const record=state[type==='player'?'players':type==='club'?'clubs':'matches'].find(x=>x.id===id);if(record)modal('Modifier la fiche',type==='player'?playerForm(record):type==='club'?clubForm(record):matchForm(record));return}if(button.dataset.delete){const [type,id]=button.dataset.delete.split(':');if(type==='clubs'&&state.teams.some(team=>team.clubId===id)){message('Supprime d’abord les équipes de ce club.');return}if(type==='clubs'&&state.matches.some(m=>m.homeClubId===id||m.awayClubId===id)){message('Ce club est lié à une rencontre.');return}if(confirm('Supprimer cette fiche ?')){if(type==='matches')await changeMatches(items=>items.filter(x=>x.id!==id));else await save(type,state[type].filter(x=>x.id!==id));render()}return}if(button.dataset.togglePlayer){const id=button.dataset.togglePlayer;composition.participantIds=composition.participantIds.includes(id)?composition.participantIds.filter(x=>x!==id):[...composition.participantIds,id];return render()}if(button.hasAttribute('data-save-composition')){if(!composition.matchId){message('Choisis une rencontre.');return}const match=state.matches.find(x=>x.id===composition.matchId),old=state.formations.find(f=>f.teamId===activeTeam()?.id&&f.matchId===match.id),record={...old,id:old?.id||crypto.randomUUID(),teamId:activeTeam()?.id,title:`${club(match.homeClubId)?.name||'Club'} – ${club(match.awayClubId)?.name||'Club'}`,...composition};await save('formations',[...state.formations.filter(f=>f.id!==record.id),record]);await changeMatches(items=>items.map(m=>m.id===match.id?{...m,participantIds:[...composition.participantIds]}:m));message('Composition enregistrée.');return render()}if(button.dataset.studio){studioLayout=button.dataset.studio;return render()}if(button.dataset.loadFormation){const f=state.formations.find(x=>x.id===button.dataset.loadFormation);if(f){composition={matchId:f.matchId,formation:f.formation,participantIds:[...(f.participantIds||[])],positions:{...(f.positions||{})}};studioLayout='formation';render()}return}if(button.hasAttribute('data-print'))return window.print();if(button.hasAttribute('data-pdf')){const result=await window.stadium.exportPdf(`SR1-Foot-${studioLayout}.pdf`);if(!result.canceled)message('PDF enregistré.');return}if(button.hasAttribute('data-export')){const result=await window.stadium.exportBackup();if(!result.canceled)message('Transfert du club exporté.');return}if(button.hasAttribute('data-import')){const result=await window.stadium.selectBackup();if(!result.canceled){transferToken=result.token;modal('Importer un transfert',`<p>Fusionner ajoute ou met à jour les fiches. Remplacer utilise entièrement le fichier importé.</p><button class="btn-secondary" data-import-mode="merge">FUSIONNER</button> <button class="btn-primary" data-import-mode="replace">REMPLACER</button>`)}return}if(button.dataset.importMode){await window.stadium.applyBackup(transferToken,button.dataset.importMode);location.reload()}}catch(error){message(error.message||'Une erreur est survenue.');console.error(error)}});
content.addEventListener('change',e=>{const filter=e.target.closest('[data-structure-filter]');if(!filter)return;clubTeamFilters[filter.dataset.structureFilter]=filter.value;render()});
content.addEventListener('input', event => {
  const { target } = event;
  if (target.form?.id !== 'match-form' || !['homeScore', 'awayScore', 'date', 'time'].includes(target.name)) return;
  const { status, homeScore, awayScore, date, time } = target.form.elements;
  status.value = statusWithFinalScore({
    status: status.value, homeScore: homeScore.valueAsNumber, awayScore: awayScore.valueAsNumber,
    date: date.value, time: time.value
  });
});
let structureSearchTimer;
content.addEventListener('input',e=>{const search=e.target.closest('[data-structure-search]');if(!search)return;clubTeamFilters.search=search.value;clearTimeout(structureSearchTimer);structureSearchTimer=setTimeout(()=>{render();const next=content.querySelector('[data-structure-search]');if(next){next.focus();next.setSelectionRange(next.value.length,next.value.length)}},180)});
document.querySelector('.topbar-context')?.addEventListener('change',async e=>{try{if(e.target.id==='topbar-club-select'){const team=teamsForClub(e.target.value)[0];if(!team)return;state.settings.mainClubId=e.target.value;state.settings.activeTeamId=team.id}else if(e.target.id==='topbar-team-select'){const team=state.teams.find(item=>item.id===e.target.value);if(!team)return;state.settings.activeTeamId=team.id;state.settings.mainClubId=team.clubId}else return;await window.stadium.write('settings',[state.settings]);branding();render();message('Équipe chargée.')}catch(error){message(error.message||'Chargement impossible.')}});
content.addEventListener('change',e=>{const input=e.target.closest('[data-image-input]');if(!input)return;const field=input.closest('.image-upload-field'),img=field?.querySelector('[data-preview-image]'),placeholder=field?.querySelector('[data-preview-placeholder]');if(!img)return;if(img.dataset.objectUrl){URL.revokeObjectURL(img.dataset.objectUrl);delete img.dataset.objectUrl}const file=input.files?.[0];if(file&&file.type.startsWith('image/')){img.dataset.objectUrl=URL.createObjectURL(file);img.src=img.dataset.objectUrl;img.hidden=false;if(placeholder)placeholder.hidden=true}else{const original=img.dataset.originalSrc;if(original){img.src=original;img.hidden=false;if(placeholder)placeholder.hidden=true}else{img.removeAttribute('src');img.hidden=true;if(placeholder)placeholder.hidden=false}}});
content.addEventListener('change',e=>{if(e.target.name==='composition-match'){composition.matchId=e.target.value;const f=state.formations.find(x=>x.teamId===activeTeam()?.id&&x.matchId===composition.matchId),m=state.matches.find(x=>x.id===composition.matchId);composition={matchId:composition.matchId,formation:f?.formation||'4-3-3',participantIds:[...(f?.participantIds||m?.participantIds||[])],positions:{...(f?.positions||{})}};render()}if(e.target.name==='formation-choice')composition.formation=e.target.value});
content.addEventListener('dragstart',e=>{const el=e.target.closest('[data-drag-player]');if(el)e.dataTransfer.setData('text/plain',el.dataset.dragPlayer)});
content.addEventListener('dragover',e=>{if(e.target.closest('#formation-pitch'))e.preventDefault()});
content.addEventListener('drop',e=>{const pitch=e.target.closest('#formation-pitch');if(!pitch)return;e.preventDefault();const id=e.dataTransfer.getData('text/plain');if(!roster().some(p=>p.id===id))return;const r=pitch.getBoundingClientRect();composition.participantIds=[...new Set([...composition.participantIds,id])];composition.positions[id]={x:Math.max(7,Math.min(93,(e.clientX-r.left)/r.width*100)),y:Math.max(7,Math.min(93,(e.clientY-r.top)/r.height*100))};render()});
content.addEventListener('submit',async e=>{e.preventDefault();const form=e.target,values=Object.fromEntries(new FormData(form)),checked=name=>[...form.querySelectorAll(`[name="${name}"]:checked`)].map(input=>input.value);try{
  if(form.id==='player-form'){const old=state.players.find(x=>x.id===editing),team=activeTeam(),teamIds=checked('playerTeam').filter(id=>state.teams.some(item=>item.id===id&&item.clubId===team?.clubId));if(!teamIds.length){message('Sélectionne au moins une équipe du club.');return}const manualStats={};for(const key of Object.keys(manualLabels))manualStats[key]=values[`manual_${key}`]===''?null:Number(values[`manual_${key}`]);const manualStatsByTeam={...(old?.manualStatsByTeam||{}),[team.id]:manualStats},manualStatsThroughByTeam={...(old?.manualStatsThroughByTeam||{}),[team.id]:values.manualThroughDate||''},teamSeasons={...(old?.teamSeasons||{})};for(const id of teamIds)if(!Object.hasOwn(teamSeasons,id))teamSeasons[id]=state.settings.activeSeasons?.[id]||'';const secondary=checked('secondaryPosition').filter(value=>positions.includes(value)&&value!==values.position),ratingSettingsByTeam={...ratingSettings(old),[team.id]:{manualOverall:values.ratingManualOverall===''?null:Math.max(1,Math.min(99,Number(values.ratingManualOverall)||1)),adjustment:Math.max(-10,Math.min(10,Number(values.ratingAdjustment)||0)),specialStyle:['blue','champion','red'].includes(values.ratingSpecialStyle)?values.ratingSpecialStyle:'',attributeLevels:Object.fromEntries(ratingLevels.map(([key])=>[key,ratingLevelValues.includes(Number(values[`ratingLevel_${key}`]))?Number(values[`ratingLevel_${key}`]):null]).filter(([,value])=>value!==null))}};const availabilityByTeam={...(old?.availabilityByTeam||{}),[team.id]:{status:['available','injured','suspended','unavailable'].includes(values.availabilityStatus)?values.availabilityStatus:'available',since:values.availabilitySince||'',note:(values.availabilityNote||'').trim()}};const record={...old,id:old?.id||crypto.randomUUID(),clubId:team.clubId,teamIds,teamId:teamIds[0],seasonId:teamSeasons[teamIds[0]]||'',teamSeasons,firstName:values.firstName.trim(),lastName:values.lastName.trim(),nickname:values.nickname.trim(),number:values.number,position:values.position,secondaryPositions:secondary,birthDate:values.birthDate,foot:values.foot,notes:values.notes.trim(),photo:await fileImage(form.elements.photo,'players',old?.photo),manualStatsByTeam,manualStatsThroughByTeam,ratingSettingsByTeam,availabilityByTeam,manualStats:old?.manualStats||manualStats,createdAt:old?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};await save('players',[...state.players.filter(x=>x.id!==record.id),record]);page='players';}
  else if(form.id==='club-form'){const old=state.clubs.find(x=>x.id===editing),record={...old,id:old?.id||crypto.randomUUID(),name:values.name.trim(),shortName:values.shortName.trim(),city:values.city.trim(),stadium:values.stadium.trim(),capacity:values.capacity,surface:checked('surface').join(', '),notes:values.notes.trim(),logo:await fileImage(form.elements.logo,'clubs',old?.logo),createdAt:old?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};await save('clubs',[...state.clubs.filter(x=>x.id!==record.id),record]);page='clubs';}
  else if(form.id==='team-form'){if(!values.clubId){message('Choisis un club.');return}const old=state.teams.find(item=>item.id===editing),team={...old,id:old?.id||crypto.randomUUID(),name:values.name.trim(),category:values.category||'',level:values.level.trim(),format:values.format||'Football à 11',clubId:values.clubId,createdAt:old?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};await save('teams',[...state.teams.filter(item=>item.id!==team.id),team]);state.settings.activeTeamId=team.id;state.settings.mainClubId=team.clubId;await window.stadium.write('settings',[state.settings]);page='clubs';}
  else if(form.id==='settings-form'){state.settings={...state.settings,headerLogo:await fileImage(form.elements.headerLogo,'settings',state.settings.headerLogo),clubLogo:await fileImage(form.elements.clubLogo,'settings',state.settings.clubLogo),showNextMatch:form.elements.showNextMatch.checked,featuredMatchId:values.featuredMatchId||''};await window.stadium.write('settings',[state.settings]);branding();page='settings';}
  else if (form.id === 'match-form') {
    if (!values.homeClubId || !values.awayClubId || values.homeClubId === values.awayClubId) {
      message('Choisis deux clubs différents.');
      return;
    }
    const homeScore = form.elements.homeScore.valueAsNumber, awayScore = form.elements.awayScore.valueAsNumber;
    const forfeitSide = { 'forfeit-home': 'home', 'forfeit-away': 'away' }[values.status] || null;
    const status = forfeitSide ? 'played' : statusWithFinalScore({ ...values, homeScore, awayScore });
    if (forfeitSide && (!Number.isNaN(homeScore) || !Number.isNaN(awayScore))) {
      if (!matchHasScore({ homeScore, awayScore }) || (forfeitSide === 'home' ? homeScore >= awayScore : awayScore >= homeScore)) {
        message('Saisis un score officiel donnant la défaite au club forfait, ou laisse les deux scores vides.');
        return;
      }
    }
    if (status === 'planned' && !values.date) {
      message('Indique la date de la rencontre à venir.');
      return;
    }
    if (status === 'planned' && matchHasScore({ homeScore, awayScore })) {
      message('Le coup d’envoi est à venir. Vérifie la date ou efface le score final.');
      return;
    }
    const matchId = editing || crypto.randomUUID();
    const teamId = activeTeam()?.id, seasonId = activeSeasonId();
    const participantIds = checked('participant');
    const participantsEdited = !editing || [...form.querySelectorAll('[name="participant"]')]
      .some(input => input.checked !== input.defaultChecked);
    const rosterIds = new Set(roster().map(player => player.id));
    const changedAt = new Date().toISOString();
    await changeMatches(matches => {
      const old = matches.find(item => item.id === matchId);
      const unlistedParticipants = (old?.participantIds || []).filter(id => !rosterIds.has(id));
      const match = {
        ...old, id: matchId, teamId: old ? old.teamId : teamId, seasonId: old ? (old.seasonId || '') : seasonId,
        homeClubId: values.homeClubId, awayClubId: values.awayClubId, competition: matchCompetitionName(values.competition),
        status, forfeitSide, date: values.date, time: values.time || '21:00',
        homeScore: Number.isInteger(homeScore) ? homeScore : null,
        awayScore: Number.isInteger(awayScore) ? awayScore : null,
        venue: values.venue.trim() || club(values.homeClubId)?.stadium || '',
        surface: checked('surface').join(', '), notes: values.notes.trim(),
        participantIds: participantsEdited ? [...new Set([...participantIds, ...unlistedParticipants])] : old?.participantIds || [],
        createdAt: old?.createdAt || changedAt, updatedAt: changedAt
      };
      return old ? matches.map(item => item.id === matchId ? match : item) : [...matches, match];
    });
    if (page !== 'facts') page = 'matches';
  }
  closeModal();render();message('Enregistrement effectué.');
}catch(error){console.error(error);message(`Enregistrement impossible : ${error.message}`)}});
function cardCounts(s){return `<span class="player-discipline"><span title="Cartons jaunes" aria-label="${s.yellowCards} cartons jaunes"><i class="card-symbol yellow"></i>${s.yellowCards}</span><span title="Cartons rouges" aria-label="${s.redCards} cartons rouges"><i class="card-symbol red"></i>${s.redCards}</span><span title="Cartons blancs" aria-label="${s.whiteCards} cartons blancs"><i class="card-symbol white"></i>${s.whiteCards}</span></span>`;}
function playersOverview(){
  const players=roster(),totals=stats();
  const grouped = [...positionCategories, 'À définir'].map(position => ({
    position, players: players.filter(player => playerCategory(player) === position)
  })).filter(group => group.players.length);
  const actions=p=>`<div class="table-actions player-management-actions" aria-label="Gestion de ${esc(label(p))}"><button class="player-action player-action-edit" data-edit="player:${esc(p.id)}" title="Modifier ${esc(label(p))}" aria-label="Modifier ${esc(label(p))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4l11-11a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4M4 20l5-1"/></svg></button><button class="player-action player-action-delete" data-delete="players:${esc(p.id)}" title="Supprimer ${esc(label(p))}" aria-label="Supprimer ${esc(label(p))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/></svg></button></div>`;
  const injuryIcon='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M12 3h8v9h9v8h-9v9h-8v-9H3v-8h9z" fill="currentColor"/></svg>';
  const grid = players.length ? `<div class="profile-groups">${grouped.map(group => `<section class="profile-group">
    <div class="profile-group-title"><h3>${esc(group.position)}</h3><span>${group.players.length}</span></div>
    <div class="profile-grid">${group.players.map(player => {
      const s = totals.get(player.id), rating = playerRating(player, s);
      const role = primaryPosition(player), secondary = secondaryPositions(player), a = rating.attributes, availability = playerAvailability(player), injuryCount = Number(s.injuries)||0;
      return `<article class="profile-card rating-${rating.tier}"><div class="profile-portrait">
        ${photo(player.photo, label(player), 'profile-picture')}${ratingMiniRating(player, rating)}<h3 class="profile-photo-name" title="${esc(label(player))}">${esc(label(player))}</h3>
      </div><div class="profile-info">
        <p title="${esc(positionName(role))}">${positionBadge(player)}<span>${esc(secondary.length ? secondary.join(' · ') : positionInfo(role)?.label || 'Poste à définir')}</span></p>
        <div class="profile-rating-stats">${[['VIT',a.pace],['TIR',a.shooting],['PAS',a.passing],['DRI',a.dribbling],['DEF',a.defending],['PHY',a.physical]].map(([key,value])=>`<span class="${Number(value)>=75?'elite':Number(value)>=60?'strong':Number(value)>=45?'standard':'low'}"><b>${value}</b>${key}</span>`).join('')}</div><div class="profile-match-stats" aria-label="Statistiques de match"><span title="Buts"><b>${s.goals}</b><small><i>⚽</i> Buts</small></span><span title="Passes décisives"><b>${s.assists}</b><small><i>✦</i> Passes</small></span><span title="Cartons jaunes"><b>${s.yellowCards}</b><small><i class="profile-card-symbol yellow"></i> Jaunes</small></span><span title="Cartons rouges"><b>${s.redCards}</b><small><i class="profile-card-symbol red"></i> Rouges</small></span><span title="Cartons blancs"><b>${s.whiteCards}</b><small><i class="profile-card-symbol white"></i> Blancs</small></span><span title="Matchs joués"><b>${s.matchesPlayed}</b><small><i>◉</i> Matchs</small></span></div>${availability.status!=='available'||injuryCount?`<span class="profile-availability-icon ${availability.status==='available'?'injury-history':availability.status}" title="${esc(availability.status==='injured'?`Actuellement blessé${availability.note?` · ${availability.note}`:''}`:availability.status!=='available'?`${playerAvailabilityLabel(player)}${availability.note?` · ${availability.note}`:''}`:`${injuryCount} blessure${injuryCount>1?'s':''} signalée${injuryCount>1?'s':''} en match`)}" aria-label="${esc(availability.status==='available'?'Blessure signalée en match':playerAvailabilityLabel(player))}">${availability.status==='suspended'?'⛔':availability.status==='unavailable'?'!':injuryIcon}</span>`:''}
        <div class="profile-controls">${actions(player)}</div>
      </div></article>`;
    }).join('')}</div></section>`).join('')}</div>` : '<div class="empty-grid">Aucun joueur enregistré. Ajoute une fiche pour commencer.</div>';
  const list=`<div class="table-responsive"><table class="data-table players-list-table"><thead><tr><th>JOUEUR</th><th>POSTE PRINCIPAL / SECONDAIRES</th><th>MATCHS</th><th>BUTS</th><th>PASSES</th><th title="Cartons jaunes">🟨</th><th title="Cartons rouges">🟥</th><th title="Cartons blancs">⬜</th><th>ACTIONS</th></tr></thead><tbody>${grouped.map(group=>`<tr class="players-group-row"><th colspan="9" scope="rowgroup">${esc(group.position)} · ${group.players.length} joueur${group.players.length>1?'s':''}</th></tr>${group.players.map(p=>{const s=totals.get(p.id);return `<tr><td class="player-name">${photo(p.photo,label(p),'players-list-photo')}<b>${esc(label(p))}</b></td><td><div class="player-position-line">${positionBadge(p)}<span>${esc(secondaryPositions(p).join(' · ')||'—')}</span></div></td><td>${s.matchesPlayed}</td><td>${s.goals}</td><td>${s.assists}</td><td>${s.yellowCards}</td><td>${s.redCards}</td><td>${s.whiteCards}</td><td>${actions(p)}</td></tr>`}).join('')}`).join('')}</tbody></table></div>`;
  return `${header('Profils <span>joueurs.</span>','L’effectif de ton équipe et ses statistiques.', '<button class="btn-primary page-action" data-new="player">＋ NOUVEAU JOUEUR</button>')}<section class="panel list-panel"><div class="list-title"><div><span class="panel-label">TON GROUPE</span><h2>Joueurs enregistrés</h2></div><div class="list-controls"><div class="view-toggle"><button class="view-btn ${view.players==='grid'?'active':''}" data-view="players:grid">▦ Grille</button><button class="view-btn ${view.players==='list'?'active':''}" data-view="players:list">☷ Liste</button></div><span class="list-count">${players.length} joueurs</span></div></div>${view.players==='grid'?grid:list}</section>`;
}
let statsShowAllPlayers = false;
function statsOverview(){
  const totals=stats(),played=fixtures().filter(m=>m.status==='played').slice().sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const matchRows=played.map(m=>{const home=club(m.homeClubId),away=club(m.awayClubId),scored=Number.isInteger(m.homeScore)&&Number.isInteger(m.awayScore),own=m.homeClubId===ownClub()?m.homeScore:m.awayScore,other=m.homeClubId===ownClub()?m.awayScore:m.homeScore;const kind=!scored?'unknown':own>other?'win':own<other?'loss':'draw';const result=matchForfeitLabel(m)||{unknown:'⚠ À compléter',win:'✓ Victoire',loss:'✕ Défaite',draw:'↔ Match nul'}[kind];const comp=m.competition||'Rencontre';const type=comp==='Championnat'?'league':comp==='Coupe'?'cup':comp==='Tournoi'?'tournament':comp==='Amicale'?'friendly':'other';return `<tr class="stats-result-row ${kind}"><td><b>${esc(date(m.date))}</b>${m.time?`<small>${esc(m.time)}</small>`:''}</td><td><div class="stats-result-club">${logo(home,'stats-result-logo')}<b title="${esc(home?.name||'Club')}">${esc(home?.name||'Club')}</b></div></td><td class="stats-result-score">${scored?`${m.homeScore} – ${m.awayScore}`:'— – —'}</td><td><div class="stats-result-club">${logo(away,'stats-result-logo')}<b title="${esc(away?.name||'Club')}">${esc(away?.name||'Club')}</b></div></td><td><span title="${esc(comp)}" class="competition-pill ${type}">${{league:'🏆',cup:'🥇',tournament:'🎖',friendly:'⚽',other:'◆'}[type]} ${esc(comp)}</span></td><td><span title="${esc(result)}" class="stats-result-badge ${kind}${m.forfeitSide ? ' forfeit' : ''}">${result}</span></td></tr>`}).join('');
  const keepers=roster().filter(isGoalkeeper);
  const outfield=roster().filter(p=>!isGoalkeeper(p)).sort((a,b)=>totals.get(b.id).goals-totals.get(a.id).goals||totals.get(b.id).assists-totals.get(a.id).assists||label(a).localeCompare(label(b),'fr'));
  const players=[...keepers,...outfield], visible=statsShowAllPlayers?players:[...keepers,...outfield.slice(0,10)];
  const datedMatches=played.filter(match=>match.date&&matchCountsForPlayers(match)).sort((a,b)=>`${b.date}T${b.time||'00:00'}`.localeCompare(`${a.date}T${a.time||'00:00'}`));
  const recentForm=player=>{const recent=datedMatches.filter(match=>statsMatchParticipants(match).has(player.id)).slice(0,5).reverse(),missing=Math.max(0,5-recent.length);return `${'<span class="player-result-dot empty" title="Aucun résultat renseigné">•</span>'.repeat(missing)}${recent.map(match=>{const own=match.homeClubId===ownClub()?match.homeScore:match.awayScore,opponent=match.homeClubId===ownClub()?match.awayScore:match.homeScore,kind=own>opponent?'win':own<opponent?'loss':'draw',result=kind==='win'?'Victoire':kind==='loss'?'Défaite':'Match nul',title=`${result} · ${date(match.date)} · ${club(match.homeClubId)?.name||'Club'} ${match.homeScore} – ${match.awayScore} ${club(match.awayClubId)?.name||'Club'}`;return `<span class="player-result-dot ${kind}" title="${esc(title)}" aria-label="${esc(title)}">${kind==='win'?'✓':kind==='loss'?'×':'−'}</span>`}).join('')}`};
  const playerCards=visible.map(p=>{const s=totals.get(p.id),keeper=isGoalkeeper(p);return `<tr><td><div class="stats-clean-player">${photo(p.photo,label(p),'stats-clean-photo')}<b title="${esc(label(p))}">${esc(label(p))}</b>${positionBadge(p)}</div></td><td>${s.matchesPlayed}</td><td>${s.goals}</td><td>${s.assists}</td><td>${s.yellowCards}</td><td>${s.redCards}</td><td>${s.whiteCards}</td><td>${keeper?s.cleanSheets:'—'}</td><td>${keeper?s.goalsConceded:'—'}</td><td>${keeper?s.keeperWon:'—'}</td><td>${keeper?s.keeperLost:'—'}</td><td><div class="player-result-dots stats-player-form">${recentForm(p)}</div></td></tr>`}).join('');
  return `${header('Statistiques <span>du club.</span>','Résultats et performances de l’équipe.',`<span class="season-tag">⚽ ${played.length} MATCHS JOUÉS</span>`)}<div class="stats-overview"><div class="stats-content-left"><section class="panel stats-clean-panel"><div class="panel-heading"><div><span class="panel-label">RÉSULTATS DE L’ÉQUIPE</span><h2>⚽ Matchs joués</h2></div><button class="panel-link" data-go="matches">CALENDRIER ↗</button></div><div class="stats-clean-scroll"><table class="stats-results-table"><thead><tr><th>DATE</th><th>DOMICILE</th><th>SCORE</th><th>VISITEUR</th><th title="Compétition" aria-label="Compétition">🏆</th><th title="Résultat" aria-label="Résultat">⚑</th></tr></thead><tbody>${matchRows||'<tr><td colspan="6" class="stats-empty">Aucune rencontre jouée.</td></tr>'}</tbody></table></div></section><section class="panel stats-clean-panel stats-players-panel"><div class="panel-heading"><div><span class="panel-label">PERFORMANCE DE L’EFFECTIF</span><h2>⚽ Joueurs</h2></div><div class="stats-form-legend"><span><i class="player-result-dot win">✓</i> V</span><span><i class="player-result-dot draw">−</i> N</span><span><i class="player-result-dot loss">×</i> D</span>${outfield.length>10?`<button class="panel-link" type="button" data-stats-toggle-all>${statsShowAllPlayers?'TOP 10':'VOIR TOUS'} ↗</button>`:''}</div></div><div class="stats-player-list"><table class="stats-player-table"><thead><tr><th>Joueur</th><th title="Matchs joués">Matchs</th><th>Buts</th><th>Passes</th><th title="Cartons jaunes">🟨</th><th title="Cartons rouges">🟥</th><th title="Cartons blancs">⬜</th><th title="Clean sheets">🧤 0</th><th title="Buts encaissés">🥅</th><th title="Duels gagnés">🧤 ✓</th><th title="Duels perdus">🧤 ×</th><th title="Cinq derniers résultats">Forme</th></tr></thead><tbody>${playerCards||'<tr><td colspan="12">Aucun joueur enregistré.</td></tr>'}</tbody></table><p class="stats-player-legend">🧤 0 : clean sheets · 🥅 : buts encaissés · 🧤 ✓ / × : duels gagnés / perdus · la forme affiche les 5 derniers matchs auxquels le joueur a participé.</p></div></section>${statsPlayerFormTables()}</div><div class="stats-content-right">${statsInsights()}</div></div>`;
}
function branding(){
  appRenderMatchSelector();
  const activeClub=club(ownClub());
  const name=activeClub?.name || activeTeam()?.name || 'SR1 Foot';
  const logoUrl=imageUrl(activeClub?.logo);
  const crestUrl=logoUrl || imageUrl(state.settings.clubLogo);
  const appLogoUrl='assets/sr1foot-logo.png';
  // Le logo applicatif reste dans la barre latérale ; le fil d’Ariane doit
  // afficher le blason du club actif.
  const headUrl=crestUrl || appLogoUrl;
  const crest=document.getElementById('brand-crest'),head=document.getElementById('app-header-logo');
  crest.innerHTML=`<img src="${appLogoUrl}" alt="Logo SR1 FOOT">`;
  head.hidden=!headUrl;
  if(headUrl)head.src=headUrl;else head.removeAttribute('src');
  const crumb=document.querySelector('.crumb > span'); if(crumb)crumb.textContent=name;
  const brandName=document.querySelector('.brand-copy small'); if(brandName)brandName.textContent=name;
  const chipName=document.querySelector('.club-chip b'); if(chipName)chipName.textContent=name;
  const chipCrest=document.querySelector('.mini-crest'); if(chipCrest)chipCrest.textContent=activeClub?.shortName||name.slice(0,4).toUpperCase();
  const seasonLabel=document.querySelector('.season-switch b'); if(seasonLabel)seasonLabel.textContent=activeSeasonName();
  const clubSelect=document.getElementById('topbar-club-select'),teamSelect=document.getElementById('topbar-team-select');
  if (clubSelect) {
    const clubs = managedClubs();
    clubSelect.innerHTML = clubs.map(item => `<option value="${esc(item.id)}" ${item.id===ownClub()?'selected':''}>${esc(item.name)}</option>`).join('') || '<option value="">Aucun club géré</option>';
    const selectedClub = clubs.find(item => item.id === clubSelect.value);
    appRenderContextLogos('topbar-club-logos', selectedClub ? [selectedClub] : []);
  }
  if (teamSelect) {
    const teams = teamsForClub(ownClub());
    teamSelect.innerHTML = teams.map(item => `<option value="${esc(item.id)}" ${item.id===activeTeam()?.id?'selected':''}>${esc(item.name)}${item.category?` · ${esc(item.category)}`:''}</option>`).join('') || '<option value="">Aucune équipe</option>';
    const selectedTeam = teams.find(item => item.id === teamSelect.value);
    appRenderContextLogos('topbar-team-logos', selectedTeam ? [club(selectedTeam.clubId)] : []);
  }
}
function performanceBadges(metrics) {
  return `<span class="performance-badges">${metrics.map(([icon, value, labelText, tone]) =>
    `<span class="performance-badge ${tone}"><span aria-hidden="true">${icon}</span> <b>${value}</b> ${esc(labelText)}</span>`).join('')}</span>`;
}

function matchRecordBadges(s) {
  return [
    ['⚽', s.matchesPlayed, s.matchesPlayed === 1 ? 'Match' : 'Matchs', 'match'],
    ['✓', s.wins, 'Victoires', 'win'], ['↔', s.draws, 'Nuls', 'draw'], ['×', s.losses, 'Défaites', 'loss']
  ];
}

function dashboardOverview(){
  const players=roster(), totals=stats();
  const matches=fixtures().slice().sort((a,b)=>`${a.date||'9999-12-31'}T${a.time||'23:59'}`.localeCompare(`${b.date||'9999-12-31'}T${b.time||'23:59'}`));
  const today=new Date(); today.setHours(0,0,0,0);
  const upcoming=matches.filter(m=>m.status!=='played'&&(!m.date||new Date(`${m.date}T12:00:00`)>=today));
  const featured=matches.find(m=>m.id===state.settings.featuredMatchId);
  const next=appCurrentMatch()||featured||upcoming[0];
  const featuredMatch = next ? `<div class="dashboard-featured-content">
    <div class="dashboard-featured-meta"><span>◇ ${esc(next.competition || 'Rencontre')}</span><span>◷ ${esc(date(next.date))}${next.time ? ` · ${esc(next.time)}` : ''}</span></div>
    <div class="dashboard-featured-score">${[['Domicile', next.homeClubId], ['Visiteur', next.awayClubId]].map(([side, id]) => {
      const item = club(id);
      return `<div class="dashboard-featured-team" title="${esc(side)} · ${esc(item?.name || side)}">${logo(item, 'dashboard-featured-crest')}<strong>${esc(item?.name || side)}</strong></div>`;
    }).join('')}<div class="dashboard-featured-result"><b>${matchHasScore(next) ? `${next.homeScore} – ${next.awayScore}` : 'VS'}</b><small>${matchForfeitLabel(next) || (next.status === 'played' ? 'Match joué' : 'À venir')}</small></div></div>
    ${next.venue ? `<div class="dashboard-featured-venue">⌖ ${esc(next.venue)}</div>` : ''}
  </div>` : '<p class="empty-inline">Aucune rencontre à venir.</p>';
  const list=upcoming.length?upcoming.slice(0,5):matches.filter(m=>m.status==='played').slice(-5).reverse();
  const calendar=list.length?list.map(m=>{const a=club(m.homeClubId),b=club(m.awayClubId),scored=Number.isInteger(m.homeScore)&&Number.isInteger(m.awayScore),own=m.homeClubId===ownClub()?m.homeScore:m.awayScore,opponent=m.homeClubId===ownClub()?m.awayScore:m.homeScore,status=m.status!=='played'?'upcoming':!scored?'unscored':own>opponent?'won':own<opponent?'lost':'draw',result=m.status!=='played'?'À VENIR':!scored?'SCORE À SAISIR':own>opponent?'VICTOIRE':own<opponent?'DÉFAITE':'MATCH NUL',competition=String(m.competition||'Rencontre'),type=competition.toLowerCase().includes('champ')?'league':competition.toLowerCase().includes('coupe')?'cup':competition.toLowerCase().includes('tournoi')?'tournament':'friendly',icon=type==='league'?'🏆':type==='cup'?'🏅':type==='tournament'?'🎯':'⚡';return `<article class="dashboard-fixture dashboard-fixture-${type} ${status}"><div class="fixture-date"><span class="fixture-date-icon">${icon}</span><div><b>${esc(date(m.date))}</b><small>${esc(m.time||'Horaire à définir')}</small></div></div><div class="fixture-competition"><span class="fixture-type-icon" aria-hidden="true">${icon}</span><b>${esc(competition)}</b></div><div class="fixture-club fixture-home">${logo(a,'opponent-mark')}<strong>${esc(a?.name||'Club')}</strong></div><span class="fixture-versus">VS</span><div class="fixture-club fixture-away"><strong>${esc(b?.name||'Club')}</strong>${logo(b,'opponent-mark')}</div><div class="fixture-venue">${m.venue?`⌖ ${esc(m.venue)}`:'Lieu à définir'}</div><span class="fixture-status ${status}">${scored?`<span class="fixture-score">${m.homeScore} – ${m.awayScore}</span>`:''}<span>${matchForfeitLabel(m) || result}</span></span></article>`}).join(''):'<div class="empty-inline">Aucune rencontre enregistrée. Ajoute une rencontre dans le calendrier.</div>';
  const keepers=players.filter(isGoalkeeper);
  const outfield=players.filter(p=>!isGoalkeeper(p)).sort((a,b)=>totals.get(b.id).goals-totals.get(a.id).goals||totals.get(b.id).assists-totals.get(a.id).assists||label(a).localeCompare(label(b),'fr'));
  const performance=(people,keeper)=>people.length?`<div class="dashboard-performance-table" role="table" aria-label="${keeper?'Statistiques des gardiens':'Statistiques des joueurs'}"><div class="dashboard-performance-head" role="row"><span role="columnheader">JOUEUR · BILAN DES MATCHS</span><span role="columnheader">${keeper?'DUELS GAGNÉS':'BUTS'}</span><span role="columnheader">${keeper?'DUELS PERDUS':'PASSES'}</span><span role="columnheader" class="performance-card-heading" title="Cartons jaunes" aria-label="Cartons jaunes"><i class="card-symbol yellow"></i></span><span role="columnheader" class="performance-card-heading" title="Cartons rouges" aria-label="Cartons rouges"><i class="card-symbol red"></i></span><span role="columnheader" class="performance-card-heading" title="Cartons blancs" aria-label="Cartons blancs"><i class="card-symbol white"></i></span></div>${people.map(p=>{const s=totals.get(p.id);return `<div class="dashboard-performance-row" role="row"><div class="dashboard-performance-player" role="cell">${photo(p.photo,label(p),'performance-avatar')}<span><b>${esc(label(p))}</b>${performanceBadges(matchRecordBadges(s))}</span></div><div class="performance-value ${keeper?'keeper-won':'goals'}" role="cell"><span aria-hidden="true">${keeper?'🧤':'⚽'}</span><b>${keeper?s.keeperWon:s.goals}</b></div><div class="performance-value ${keeper?'keeper-lost':'assists'}" role="cell"><span aria-hidden="true">${keeper?'↘':'✦'}</span><b>${keeper?s.keeperLost:s.assists}</b></div><div class="performance-card-value yellow" role="cell">${s.yellowCards}</div><div class="performance-card-value red" role="cell">${s.redCards}</div><div class="performance-card-value white" role="cell">${s.whiteCards}</div></div>`}).join('')}</div>`:'<div class="empty-inline">Aucun joueur enregistré.</div>';
  const rosterCards=players.slice().sort((a,b)=>positions.indexOf(primaryPosition(a))-positions.indexOf(primaryPosition(b))||label(a).localeCompare(label(b),'fr')).map(p=>{
    const info=positionInfo(primaryPosition(p)),injured=playerAvailability(p).status==='injured'||Number(totals.get(p.id)?.injuries)>0;
    return `<article class="dashboard-compact-player ${injured?'injured':''}"><div class="dashboard-roster-portrait">${photo(p.photo,label(p),'dashboard-roster-photo')}${injured?'<span class="dashboard-roster-injury" role="img" aria-label="Blessé actuellement" title="Blessé actuellement">⚕</span>':''}</div><b title="${esc(label(p))}">${esc(label(p))}</b><small title="${esc(positionName(primaryPosition(p)))}"><i aria-hidden="true">${info?.icon||'◉'}</i> ${esc(info?.code||'—')}${injured?' · Blessé':''}</small></article>`;
  }).join('');
  const scored=matches.filter(m=>m.status==='played'&&Number.isInteger(m.homeScore)&&Number.isInteger(m.awayScore));
  const record=scored.reduce((sum,m)=>{const own=m.homeClubId===ownClub()?m.homeScore:m.awayScore,opponent=m.homeClubId===ownClub()?m.awayScore:m.homeScore;sum.goals+=own;sum.conceded+=opponent;sum[own>opponent?'wins':own<opponent?'losses':'draws']++;return sum},{wins:0,draws:0,losses:0,goals:0,conceded:0});
  const summary=`<section class="panel panel-pad dashboard-summary"><div class="panel-heading"><div><span class="panel-label">BILAN DE L’ÉQUIPE</span><h2>Les chiffres de la saison</h2></div><button class="panel-link" data-go="stats">TOUTES LES STATS ↗</button></div><div class="dashboard-summary-grid"><div><span>🏆 Victoires</span><b>${record.wins}</b></div><div><span>🤝 Nuls</span><b>${record.draws}</b></div><div><span>⚑ Défaites</span><b>${record.losses}</b></div><div><span>⚽ Buts marqués</span><b>${record.goals}</b></div><div><span>🧤 Buts encaissés</span><b>${record.conceded}</b></div><div><span>📊 Matchs avec score</span><b>${scored.length}</b></div></div><p class="dashboard-summary-note">Bilan calculé sur les rencontres jouées dont le score est renseigné.</p></section>`;
  return `<div class="dashboard-page">${header('Tableau de <span>bord.</span>','Toute la vie de ton club, au même endroit.',`<button class="season-tag dashboard-structure-link" data-go="clubs"><i>◆</i> ${state.teams.length} ÉQUIPES · GÉRER ↗</button>`)}<div class="metric-row"><article class="metric-card"><span class="metric-icon blue">♙</span><span class="metric-label">JOUEURS DE L’ÉQUIPE</span><b>${players.length}<small> profils</small></b><button data-go="players">VOIR L’EFFECTIF ↗</button></article><article class="metric-card"><span class="metric-icon garnet">◉</span><span class="metric-label">RENCONTRES DE L’ÉQUIPE</span><b>${matches.length}<small> au calendrier</small></b><button data-go="matches">VOIR LES MATCHS ↗</button></article><article class="metric-card"><span class="metric-icon violet">♜</span><span class="metric-label">ÉQUIPE CHARGÉE</span><b class="metric-team-name">${esc(activeTeam()?.name||'Aucune')}</b><button data-go="clubs">CHANGER D’ÉQUIPE ↗</button></article></div>${state.settings.showNextMatch!==false?`<section class="panel panel-pad dashboard-next-match"><div class="panel-heading"><h2>Match à la une</h2><button class="panel-link" data-go="matches">CALENDRIER ↗</button></div>${featuredMatch}</section>`:''}<div class="dashboard-masonry"><div class="dashboard-stack"><section class="panel panel-pad dashboard-calendar"><div class="panel-heading"><div><span class="panel-label">RENCONTRES · ${esc(activeTeam()?.name||'ÉQUIPE')}</span><h2>Calendrier des matchs</h2></div><button class="panel-link" data-go="matches">TOUT VOIR ↗</button></div>${calendar}</section>${summary}<section class="panel panel-pad"><div class="panel-heading"><div><span class="panel-label">PERFORMANCE · ${esc(activeTeam()?.name||'ÉQUIPE')}</span><h2>Statistiques de l’effectif</h2></div><button class="panel-link" data-go="stats">STATS ↗</button></div><div class="performance-tables"><section class="performance-table-block"><h3>Gardiens · duels face-à-face</h3>${performance(keepers,true)}</section><section class="performance-table-block"><h3>Joueurs · buts et passes décisives</h3>${performance(outfield,false)}</section></div></section></div><div class="dashboard-stack"><section class="panel panel-pad dashboard-team-panel"><div class="panel-heading"><div><span class="panel-label">ÉQUIPE CHARGÉE</span><h2>${esc(activeTeam()?.name||'Aucune équipe')}</h2></div><button class="panel-link" data-edit-team="${esc(activeTeam()?.id||'')}">✎ MODIFIER</button></div><p class="active-team-context">${esc(club(ownClub())?.name||'Club')} · ${esc(teamDescription(activeTeam()))}</p>${seasonControls()}</section><section class="panel panel-pad"><div class="panel-heading"><div><span class="panel-label">EFFECTIF DE L’ÉQUIPE</span><h2>Joueurs de l’équipe</h2></div><button class="panel-link" data-go="players">GÉRER ↗</button></div><div class="dashboard-player-grid">${rosterCards||'<div class="empty-inline">Aucun joueur affecté à cette équipe.</div>'}</div></section></div></div><footer class="page-footer"><span>SR1 FOOT · ${esc(club(ownClub())?.name||'CLUB')} · ${esc(activeTeam()?.name||'ÉQUIPE')}</span><span>DONNÉES LOCALES</span></footer></div>`;
}
async function initialize(){
  try{
    const snapshot = await window.stadium.snapshot();
    Object.assign(state, snapshot, { settings: snapshot.settings[0] || {} });
    const enrichedFcbjPlayers = state.players.map(player => {
      const officialPhoto = fcbjOfficialPlayerAssets[player.id];
      const asset = fcbjPublicPlayerAssets[player.id];
      if (!officialPhoto && !asset) return player;
      if (officialPhoto) return { ...player, photo: officialPhoto, manualStatsByTeam: { ...(player.manualStatsByTeam || {}), 'team-fcbj-fanion-n2': {} }, notes: `${player.notes || ''}`.replace(/ Statistiques publiques saison 2026\/2027 intégrées depuis Global Sports Archive\.?$/, '').replace(/ Statistiques individuelles publiques non détaillées\.?$/, ' Portrait officiel FCBJ 2026/2027 intégré.') };
      const teamId = 'team-fcbj-fanion-n2';
      const stats = { ...(player.manualStatsByTeam?.[teamId] || {}), ...asset.stats };
      return { ...player, photo: asset.photo, manualStatsByTeam: { ...(player.manualStatsByTeam || {}), [teamId]: stats }, notes: `${player.notes || ''}`.replace(/ Statistiques individuelles publiques non détaillées\.?$/, ' Statistiques publiques saison 2026/2027 intégrées depuis Global Sports Archive.') };
    });
    if (JSON.stringify(enrichedFcbjPlayers) !== JSON.stringify(state.players)) await save('players', enrichedFcbjPlayers);
    if(!state.teams.length){
      const team={id:crypto.randomUUID(),name:'Équipe principale',category:'Seniors',level:'',format:'Football à 11',clubId:state.settings.mainClubId||state.clubs[0]?.id||'',createdAt:new Date().toISOString()};
      await save('teams',[team]);state.settings.activeTeamId=team.id;state.settings.mainClubId=team.clubId;await window.stadium.write('settings',[state.settings]);
    }
    const knownTeams={
      'b5c3e44c-99a3-4055-ae59-d554c8e31de6':{name:'Vétérans à 11',category:'Vétérans',level:'Vétérans',format:'Football à 11'},
      '00731506-7073-4732-a9e3-ac3faa01fbae':{name:'Seniors 3',category:'Seniors',level:'D5',format:'Football à 11'},
      'e45003ec-d727-434e-ab40-b454261ee50a':{name:'Équipe Ligue 1',category:'Seniors',level:'Ligue 1',format:'Football à 11'}
    };
    const normalizedTeams=state.teams.map(team=>knownTeams[team.id]?{...team,...knownTeams[team.id]}:{...team,format:team.format||'Football à 11'});
    if(JSON.stringify(normalizedTeams)!==JSON.stringify(state.teams))await save('teams',normalizedTeams);
    const migrated=state.players.map(player=>{
      const position=legacyPositions[player.position]||player.position||'',secondary=[...new Set((player.secondaryPositions||[]).map(value=>legacyPositions[value]||value).filter(value=>positions.includes(value)&&value!==position))];
      const legacyTeam=state.teams.find(team=>team.id===player.teamId),clubId=player.clubId||legacyTeam?.clubId||'';
      const allowed=new Set(state.teams.filter(team=>team.clubId===clubId).map(team=>team.id));
      const teamIds=[...new Set([...(player.teamIds||[]),player.teamId].filter(id=>allowed.has(id)))];
      const teamSeasons={...(player.teamSeasons||{})};if(player.teamId&&!Object.hasOwn(teamSeasons,player.teamId))teamSeasons[player.teamId]=player.seasonId||'';
      const manualStatsByTeam={...(player.manualStatsByTeam||{})};if(player.teamId&&!Object.hasOwn(manualStatsByTeam,player.teamId))manualStatsByTeam[player.teamId]={...(player.manualStats||{})};
      return {...player,clubId,teamIds,teamSeasons,manualStatsByTeam,position,secondaryPositions:secondary,updatedAt:player.updatedAt||new Date().toISOString()};
    });
    if(JSON.stringify(migrated)!==JSON.stringify(state.players))await save('players',migrated);
    const teamMatches=state.matches.map(match=>{if(match.teamId)return match;const candidates=state.teams.filter(team=>team.clubId===match.homeClubId||team.clubId===match.awayClubId);return candidates.length===1?{...match,teamId:candidates[0].id}:match});
    if(JSON.stringify(teamMatches)!==JSON.stringify(state.matches))await changeMatches(() => teamMatches);
    sharedDataReady = true;
    branding();render();
  }catch(error){console.error(error);content.innerHTML=`<div class="notice">Impossible de lire les données : ${esc(error.message)}</div>`;}
}
if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', initialize, { once: true });
else initialize();
