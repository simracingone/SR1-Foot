/* Gestionnaire de mises à jour SR1 Foot.
   Il ne remplace jamais les fichiers : il vérifie GitHub, crée deux sauvegardes
   obligatoires puis ouvre la page officielle de la version. */
const https = require('node:https');

const RELEASE_API = 'https://api.github.com/repos/simracingone/SR1-Foot/releases/latest';
const RELEASE_PREFIX = 'https://github.com/simracingone/SR1-Foot/releases/';

function versionParts(value) {
  return String(value || '0.0.0').replace(/^v/i, '').split(/[.-]/).slice(0, 3).map(part => Number.parseInt(part, 10) || 0);
}
function compareVersions(left, right) {
  const a=versionParts(left),b=versionParts(right);
  for(let index=0;index<3;index++){if(a[index]!==b[index])return a[index]>b[index]?1:-1}
  return 0;
}
function getJson(url, redirects=0) {
  return new Promise((resolve,reject)=>{
    const request=https.get(url,{headers:{Accept:'application/vnd.github+json','User-Agent':'SR1-Foot-Updater','X-GitHub-Api-Version':'2022-11-28'}},response=>{
      if(response.statusCode>=300&&response.statusCode<400&&response.headers.location&&redirects<3){response.resume();return resolve(getJson(response.headers.location,redirects+1))}
      if(response.statusCode!==200){response.resume();return reject(new Error(response.statusCode===403?'GitHub limite temporairement les vérifications. Réessaie plus tard.':`GitHub a répondu avec le code ${response.statusCode}.`))}
      let raw='';response.setEncoding('utf8');response.on('data',chunk=>{raw+=chunk;if(raw.length>2*1024*1024)request.destroy(new Error('La réponse GitHub est trop volumineuse.'))});response.on('end',()=>{try{resolve(JSON.parse(raw))}catch{reject(new Error('La réponse GitHub est invalide.'))}});
    });
    request.setTimeout(12000,()=>request.destroy(new Error('La vérification a pris trop de temps. Vérifie la connexion Internet.')));
    request.on('error',error=>reject(new Error(`Impossible de contacter GitHub : ${error.message}`)));
  });
}
function safeReleaseUrl(value){try{const url=new URL(value);return url.protocol==='https:'&&url.hostname==='github.com'&&url.href.startsWith(RELEASE_PREFIX)?url.href:''}catch{return ''}}

function registerUpdateManager({app,ipcMain,shell,projectRoot,dataDirectory,dataFiles,readCollection,collectImageAssets,fileTimestamp,filenameSlug,fs,path,crypto}) {
  let checkedRelease=null;
  ipcMain.handle('update:info',async()=>({currentVersion:app.getVersion(),repository:'https://github.com/simracingone/SR1-Foot',automatic:false}));
  ipcMain.handle('update:check',async()=>{
    const release=await getJson(RELEASE_API),latestVersion=String(release.tag_name||'').replace(/^v/i,''),currentVersion=app.getVersion(),htmlUrl=safeReleaseUrl(release.html_url);
    if(!latestVersion||!htmlUrl)throw new Error('La dernière version publiée ne peut pas être vérifiée.');
    checkedRelease={latestVersion,htmlUrl,name:String(release.name||`SR1 Foot ${latestVersion}`),notes:String(release.body||'').slice(0,8000),publishedAt:release.published_at||'',assets:(release.assets||[]).map(asset=>({name:String(asset.name||''),size:Number(asset.size)||0})).slice(0,20)};
    return {currentVersion,available:compareVersions(latestVersion,currentVersion)>0,...checkedRelease};
  });
  ipcMain.handle('update:prepare',async()=>{
    const currentVersion=app.getVersion();
    if(!checkedRelease||compareVersions(checkedRelease.latestVersion,currentVersion)<=0)throw new Error('Vérifie d’abord qu’une nouvelle version est disponible.');
    const data={};for(const key of Object.keys(dataFiles))data[key]=await readCollection(key);
    const bundle={format:'stadium-club-transfer',version:1,backupType:'before-update',appVersion:currentVersion,targetVersion:checkedRelease.latestVersion,exportedAt:new Date().toISOString(),data,assets:await collectImageAssets()};
    const bytes=Buffer.from(`${JSON.stringify(bundle)}\n`,'utf8'),hash=crypto.createHash('sha256').update(bytes).digest('hex'),filename=`SR1-Foot-avant-mise-a-jour-${filenameSlug(currentVersion,'version')}-vers-${filenameSlug(checkedRelease.latestVersion,'nouvelle-version')}-${fileTimestamp()}.stadium.json`;
    const localDirectory=path.join(projectRoot,'sauvegarde'),externalDirectory=path.join(app.getPath('documents'),'SR1 Foot','Sauvegardes mises à jour');
    await fs.mkdir(localDirectory,{recursive:true});await fs.mkdir(externalDirectory,{recursive:true});
    const writeAtomic=async destination=>{const temporary=`${destination}.tmp`;await fs.writeFile(temporary,bytes);await fs.rename(temporary,destination)};
    const localPath=path.join(localDirectory,filename),externalPath=path.join(externalDirectory,filename);
    try{await writeAtomic(localPath);await writeAtomic(externalPath)}catch(error){throw new Error(`Sauvegarde de sécurité impossible. La mise à jour est bloquée : ${error.message}`)}
    const verify=async destination=>crypto.createHash('sha256').update(await fs.readFile(destination)).digest('hex');
    if(await verify(localPath)!==hash||await verify(externalPath)!==hash)throw new Error('La vérification des sauvegardes a échoué. La mise à jour est bloquée.');
    await shell.openExternal(checkedRelease.htmlUrl);
    return {currentVersion,targetVersion:checkedRelease.latestVersion,localPath,externalPath,sha256:hash};
  });
}
module.exports={registerUpdateManager,compareVersions};
