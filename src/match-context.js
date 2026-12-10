/* Rencontre active commune : contexte d’affichage, sans modifier les données du match. */
const appMatchSelections = new Map();
let appMatchContext = '';

function appMatchKey() { return `${activeTeam()?.id || ''}:${activeSeasonId()}`; }
function appMatchList() {
  const now=new Date();now.setHours(0,0,0,0);
  const priority=match=>match.liveStarted&&match.status!=='played'?0:match.status!=='played'&&(!match.date||new Date(`${match.date}T12:00:00`)>=now)?1:match.status!=='played'?2:3;
  return fixtures().slice().sort((a,b)=>priority(a)-priority(b)||(priority(a)===1?1:-1)*`${a.date||''}T${a.time||''}`.localeCompare(`${b.date||''}T${b.time||''}`));
}
function appCurrentMatch() {
  const id=appMatchSelections.get(appMatchKey());
  return fixtures().find(match=>match.id===id);
}
function appChooseMatch(id) {
  const match=fixtures().find(item=>item.id===id);
  if(!match)return false;
  const key=appMatchKey();
  if(appMatchContext===key&&appMatchSelections.get(key)===id)return true;
  appMatchContext=key;appMatchSelections.set(key,id);
  tacticalEnsure();
  const saved=state.formations.find(item=>item.teamId===activeTeam()?.id&&(item.seasonId||'')===activeSeasonId()&&item.matchId===id);
  composition=tacticalNormalize(saved||{matchId:id,formation:composition.formation||'4-3-3',participantIds:match.participantIds||[]});
  studioCompositionId=saved?.id||'';
  if(factsMatchId!==id)factsSelectMatch(id);
  return true;
}
function appPrepareMatch() {
  const key=appMatchKey(),matches=appMatchList();
  const selected=matches.find(match=>match.id===appMatchSelections.get(key));
  const fallback=matches.find(match=>match.id===state.settings.featuredMatchId)||matches[0];
  if(selected||fallback){appChooseMatch((selected||fallback).id);return;}
  if(appMatchContext!==key||appMatchSelections.has(key)){
    appMatchContext=key;appMatchSelections.delete(key);tacticalEnsure();
    composition=tacticalNormalize({formation:composition.formation||'4-3-3'});
    factsSelectMatch('');studioCompositionId='';
  }
}
function appRenderContextLogos(containerId, clubs) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.hidden = !clubs.length;
  container.innerHTML = clubs.map(item => logo(item, 'topbar-context-crest')).join('');
}

function appRenderMatchSelector() {
  const select=document.getElementById('topbar-match-select');if(!select)return;
  const matches=appMatchList(),current=appCurrentMatch();
  appRenderContextLogos('topbar-match-logos', current ? [club(current.homeClubId), club(current.awayClubId)] : []);
  select.innerHTML=matches.map(match=>{
    const result=match.forfeitSide ? ` · ${matchForfeitLabel(match)}` : match.status==='played'&&Number.isInteger(match.homeScore)&&Number.isInteger(match.awayScore)?` · ${match.homeScore}–${match.awayScore}`:match.liveStarted&&match.status!=='played'?' · En direct':match.status==='played'?' · Terminé':' · À venir';
    const title=`${date(match.date)} · ${club(match.homeClubId)?.name||'Club'} – ${club(match.awayClubId)?.name||'Club'}${result}`;
    return `<option value="${esc(match.id)}" ${match.id===current?.id?'selected':''}>${esc(title)}</option>`;
  }).join('')||'<option value="">Aucune rencontre pour cette équipe</option>';
  select.disabled=!matches.length;
  select.title=select.selectedOptions[0]?.textContent||'Choisir une rencontre';
}
document.querySelector('.topbar-context')?.addEventListener('change',event=>{
  if(event.target.id!=='topbar-match-select')return;
  if(appChooseMatch(event.target.value))render();
});
// Les raccourcis vers une composition utilisent le même contexte global.
content.addEventListener('click',event=>{
  const button=event.target.closest('[data-load-formation]');if(!button)return;
  const saved=state.formations.find(item=>item.id===button.dataset.loadFormation);
  if(saved)appChooseMatch(saved.matchId);
},true);
