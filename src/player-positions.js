/* Référentiel des postes de football. */
const footballPositions = [
  {code:'G', label:'Gardien', category:'Gardien', icon:'🧤'},
  {code:'DG', label:'Défenseur gauche', category:'Défenseur', icon:'🛡️'},
  {code:'DC', label:'Défenseur central', category:'Défenseur', icon:'🛡️'},
  {code:'DD', label:'Défenseur droit', category:'Défenseur', icon:'🛡️'},
  {code:'MDC', label:'Milieu défensif central', category:'Milieu', icon:'◆'},
  {code:'MC', label:'Milieu central', category:'Milieu', icon:'◆'},
  {code:'MOC', label:'Milieu offensif central', category:'Milieu', icon:'◆'},
  {code:'MG', label:'Milieu gauche', category:'Milieu', icon:'◆'},
  {code:'MD', label:'Milieu droit', category:'Milieu', icon:'◆'},
  {code:'AG', label:'Ailier gauche', category:'Attaquant', icon:'⚡'},
  {code:'AD', label:'Ailier droit', category:'Attaquant', icon:'⚡'},
  {code:'AT', label:'Attaquant', category:'Attaquant', icon:'⚡'},
  {code:'BU', label:'Buteur', category:'Attaquant', icon:'⚡'}
];
const positions = footballPositions.map(item=>item.code);
const positionCategories = ['Gardien','Défenseur','Milieu','Attaquant'];
const legacyPositions = {Gardien:'G','Défenseur':'DC',Milieu:'MC',Attaquant:'BU'};
const positionInfo = value => footballPositions.find(item=>item.code===(legacyPositions[value]||value));
const primaryPosition = player => legacyPositions[player?.position] || player?.position || '';
const secondaryPositions = player => [...new Set((player?.secondaryPositions||[]).map(value=>legacyPositions[value]||value).filter(value=>positions.includes(value)&&value!==primaryPosition(player)))];
const playerCategory = player => positionInfo(primaryPosition(player))?.category || 'À définir';
const isGoalkeeper = player => primaryPosition(player)==='G';
const positionName = value => {const info=positionInfo(value);return info?`${info.code} · ${info.label}`:'Poste à définir';};
const positionBadge = player => {const value=primaryPosition(player),info=positionInfo(value);return info?`<span class="football-position-badge ${info.category.toLowerCase().replace('é','e')}">${esc(info.code)}</span>`:'<span class="football-position-badge other">—</span>';};
const playerCanPlay = (player, role) => {const wanted=legacyPositions[role]||role;if(primaryPosition(player)===wanted)return 'natural';if(secondaryPositions(player).includes(wanted))return 'secondary';return playerCategory(player)===positionInfo(wanted)?.category?'compatible':'out';};

