/* Chaque équipe conserve ses données saison par saison. */
function activeSeasonName() {
  return state.seasons.find(item=>item.teamId===activeTeam()?.id && item.id===activeSeasonId())?.name || 'Saison initiale';
}
function seasonControls() {
  const team=activeTeam();
  if(!team)return '';
  const seasons=state.seasons.filter(item=>item.teamId===team.id);
  const current=activeSeasonId();
  return `<div class="season-controls"><div><span class="panel-label">SAISON DE L’ÉQUIPE</span><p>Change de saison pour retrouver son effectif, ses rencontres et ses statistiques.</p></div><div class="season-controls-actions"><label><span class="visually-hidden">Saison active</span><select name="active-season"><option value="" ${!current?'selected':''}>Saison initiale</option>${seasons.map(item=>`<option value="${esc(item.id)}" ${current===item.id?'selected':''}>${esc(item.name)}</option>`).join('')}</select></label><button class="btn-secondary" type="button" data-season-new>＋ NOUVELLE SAISON</button></div></div>`;
}
function seasonDialog() {
  const team=activeTeam();if(!team){message('Choisis d’abord une équipe.');return;}
  modal('Nouvelle saison',`<form id="new-season-form" class="season-form"><p>Crée une saison pour ${esc(team.name)}. La saison actuellement affichée restera accessible depuis le tableau de bord.</p><div class="field"><label for="new-season-name">Nom de la saison *</label><input id="new-season-name" name="name" required maxlength="60" placeholder="Ex. 2027 / 2028"></div><label class="season-copy-choice"><input type="checkbox" name="copyPlayers" checked><span><b>Reprendre les joueurs de l’équipe</b><small>Copie les fiches et les photos pour la nouvelle saison avec des statistiques vierges.</small></span></label><div class="form-actions"><button type="button" class="btn-secondary" data-close>ANNULER</button><button type="submit" class="btn-primary">CRÉER LA SAISON</button></div></form>`);
}
content.addEventListener('click',event=>{
  const button=event.target.closest('[data-season-new]');if(!button)return;
  event.stopImmediatePropagation();seasonDialog();
},true);
content.addEventListener('change',async event=>{
  if(event.target.name!=='active-season')return;
  event.stopImmediatePropagation();
  const team=activeTeam(),selected=event.target.value;
  if(!team||selected&&!state.seasons.some(item=>item.teamId===team.id&&item.id===selected)){message('Cette saison est introuvable.');return;}
  const updated={...state.settings,activeSeasons:{...state.settings.activeSeasons,[team.id]:selected}};
  try{await window.stadium.write('settings',[updated]);state.settings=updated;render();message('Saison chargée.');}catch(error){console.error(error);message(`Impossible de charger la saison : ${error.message}`);render();}
},true);
content.addEventListener('submit',async event=>{
  if(event.target.id!=='new-season-form')return;
  event.preventDefault();event.stopImmediatePropagation();
  const form=event.target,team=activeTeam(),name=form.elements.name.value.trim();
  if(!team||!name){message('Indique le nom de la saison.');return;}
  if(state.seasons.some(item=>item.teamId===team.id&&item.name.toLocaleLowerCase('fr')===name.toLocaleLowerCase('fr'))){message('Une saison porte déjà ce nom pour cette équipe.');return;}
  const button=form.querySelector('[type="submit"]');button.disabled=true;
  const season={id:crypto.randomUUID(),teamId:team.id,clubId:team.clubId,name,createdAt:new Date().toISOString()};
  const newPlayers=form.elements.copyPlayers.checked?roster().map(player=>({...player,id:crypto.randomUUID(),seasonId:season.id,previousPlayerId:player.id,manualStats:{},createdAt:new Date().toISOString(),updatedAt:undefined})):[];
  try{
    // Les anciennes données restent intactes. Tant que le réglage n'est pas écrit,
    // la nouvelle saison n'est pas chargée, même si une écriture intermédiaire échoue.
    if(newPlayers.length)await save('players',[...state.players,...newPlayers]);
    await save('seasons',[...state.seasons,season]);
    const updated={...state.settings,activeSeasons:{...state.settings.activeSeasons,[team.id]:season.id}};
    await window.stadium.write('settings',[updated]);state.settings=updated;
    closeModal();render();message(`Saison ${name} créée et chargée.`);
  }catch(error){console.error(error);button.disabled=false;message(`Création incomplète : ${error.message}. Les saisons précédentes restent disponibles.`);}
},true);
