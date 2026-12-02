/* Convention commune pour tous les fichiers créés par SR1 Foot. */
function exportSlug(value, fallback='export') {
  const clean=String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-+|-+$/g,'').replace(/-+/g,'-');
  return clean||fallback;
}
function exportTimestamp(value=new Date()) {
  const pad=number=>String(number).padStart(2,'0');
  return `${value.getFullYear()}-${pad(value.getMonth()+1)}-${pad(value.getDate())}_${pad(value.getHours())}-${pad(value.getMinutes())}-${pad(value.getSeconds())}`;
}
function stadiumExportName(kind, extension, detail='') {
  const typeNames={club:'statistiques-club',results:'resultats',players:'statistiques-joueurs',coach:'classements-coach',connections:'connexions',standings:'classement-championnat',formation:'composition',bestteam:'equipe-type',backup:'sauvegarde-complete',season:'sauvegarde-saison'};
  const parts=['SR1-Foot',typeNames[kind]||kind,typeof activeTeam==='function'?activeTeam()?.name:'',typeof activeSeasonName==='function'?activeSeasonName():'',detail].filter(Boolean).map(value=>exportSlug(value));
  const suffix=String(extension||'').replace(/^\.+/,'');
  return `${parts.join('-').slice(0,150)}-${exportTimestamp()}.${suffix}`;
}
function exportedFileLabel(filePath) {
  return String(filePath||'').split(/[\\/]/).pop()||'fichier';
}

