/* Electron UI regression, invisible window, isolated memory writes and local previews. */
const { app, BrowserWindow, ipcMain } = require('electron');
process.on('uncaughtException',error=>{console.error(error);app.exit(1);});
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { applyLiveCommand, editMatchEvents } = require('../src/match-live.js');
const root=path.resolve(__dirname,'..'), output=path.join(root,'tmp','facts-preview');
fs.mkdirSync(path.join(output,'chromium'),{recursive:true});app.setPath('userData',path.join(output,'chromium'));app.disableHardwareAcceleration();
app.commandLine.appendSwitch('force-device-scale-factor','1');
const keys=['clubs','teams','players','matches','formations','seasons','standings','settings'];
const hashes=new Map(),data={};
for(const key of keys){const file=path.join(root,'data',key+'.json');if(!fs.existsSync(file)){data[key]=[];continue;}const bytes=fs.readFileSync(file);hashes.set(file,crypto.createHash('sha256').update(bytes).digest('hex'));data[key]=JSON.parse(bytes);}
const team=data.teams.find(t=>t.id===data.settings[0]?.activeTeamId)||data.teams[0];
const season=data.settings[0]?.activeSeasons?.[team.id]||'';
const players=data.players.filter(p=>(p.teamId===team.id||p.teamIds?.includes(team.id))&&(p.teamSeasons?.[team.id]??(p.teamId===team.id?p.seasonId||'':''))===season).slice(0,18);
assert(players.length>=12,'The local preview needs an existing squad of at least 12 players.');
const match={id:'ui-test-match',teamId:team.id,seasonId:season,date:new Date().toISOString().slice(0,10),time:'20:00',competition:'Championnat',status:'planned',homeClubId:team.clubId,awayClubId:data.clubs.find(c=>c.id!==team.clubId).id,participantIds:players.map(p=>p.id),timeline:[]};
const formation={id:'ui-test-formation',matchId:match.id,teamId:team.id,seasonId:season,formation:'4-3-3',assignments:Object.fromEntries(players.slice(0,11).map((p,i)=>['slot-'+i,p.id])),benchIds:players.slice(11).map(p=>p.id),participantIds:players.map(p=>p.id)};
data.matches.push(match);data.formations.push(formation);
const originalFormations=JSON.stringify(data.formations);
ipcMain.handle('data:snapshot',()=>data);
ipcMain.handle('backup:info',()=>({directory:output,freeBytes:1000000000,backups:[]}));
ipcMain.handle('data:write',(_event,key,records)=>{data[key]=records;return records;});
ipcMain.handle('match:patch',(_event,changes)=>{for(const change of changes){data.matches=data.matches.filter(m=>m.id!==change.id);if(change.after)data.matches.push(change.after);}return data.matches;});
const context=()=>({clubId:team.clubId,rosterIds:players.map(p=>p.id),formation,now:Date.now(),newId:crypto.randomUUID});
ipcMain.handle('match:live',(_event,{matchId,command})=>{data.matches=data.matches.map(m=>m.id===matchId?applyLiveCommand(m,command,context()):m);return data.matches;});
ipcMain.handle('match:event',(_event,{matchId,action})=>{data.matches=data.matches.map(m=>m.id===matchId?editMatchEvents(m,team.clubId,action):m);return data.matches;});
let win;const errors=[];const report=[];
const ui=code=>win.webContents.executeJavaScript('(async()=>{'+code+'})()');
async function until(expression){for(let i=0;i<150;i++){if(await ui('return '+expression))return;await new Promise(r=>setTimeout(r,30));}throw Error('Timed out: '+expression);}
async function click(selector){await ui('document.querySelector('+JSON.stringify(selector)+').click();');await until('!fdmPending&&!factsSaving');}
async function capture(name,width,height){win.setContentSize(width,height);await new Promise(r=>setTimeout(r,160));await ui('await document.fonts.ready;');const image=await win.webContents.capturePage();fs.writeFileSync(path.join(output,name+'.png'),image.toPNG());}
app.whenReady().then(async()=>{
  win=new BrowserWindow({show:false,width:1600,height:1000,useContentSize:true,webPreferences:{offscreen:true,preload:path.join(root,'src','preload.js'),contextIsolation:true,nodeIntegration:false}});
  win.webContents.on('console-message',(_event,level,message)=>{if(level>=3)errors.push(message);});
  win.webContents.on('render-process-gone',(_event,details)=>errors.push('Renderer gone: '+details.reason));
  await win.loadFile(path.join(root,'src','index.html'));
  await until('typeof sharedDataReady!=="undefined"&&sharedDataReady');
  await ui('page="matches";render();');
  assert(await ui('return Boolean(document.querySelector(".match-calendar-table .competition-pill.league i"));'));
  assert.deepEqual(await ui(`
    const container = document.createElement('div');
    container.innerHTML = ['Coupe de France', 'Ligue des champions', 'Europa League', 'Coupe'].map(matchCompetitionBadge).join('');
    return [...container.children].map(badge => [badge.classList[1], badge.lastChild.textContent]);
  `), [['french-cup', 'Coupe de France'], ['champions', 'Ligue des champions'], ['europa', 'Ligue Europa'], ['cup', 'Coupe à préciser']]);
  assert(await ui(`
    const container = document.createElement('div');
    container.innerHTML = matchForm({competition: 'Coupe régionale'});
    const input = container.querySelector('[name=competition]');
    return input.value === 'Coupe régionale' && input.list.querySelector('[value="Coupe de France"]') !== null;
  `));
  await ui('page="facts";factsSelectMatch("ui-test-match");render();');
  assert.equal(await ui('return document.querySelectorAll(".facts-live-mount .fdm-action").length'),15);
  await click('[data-control="clock"]');await until('fdmCurrent().liveStarted');
  await click('[data-player="'+players[0].id+'"]');await click('[data-action="goal"]');
  assert(await ui('return Boolean(document.querySelector(".fdm-assist-dialog"))'),'Goal must open assist prompt');
  await ui('document.querySelector("[data-assist-player]").value='+JSON.stringify(players[1].id));await click('[data-control="save-assist"]');
  assert.equal(data.matches.find(m=>m.id===match.id).timeline.at(-1).relatedPlayerId,players[1].id);
  assert(await ui('return state.matches.find(m=>m.id==="ui-test-match").timeline.at(-1).relatedPlayerId===fdmCurrent().timeline.at(-1).relatedPlayerId'),'Main data did not receive shared live changes');
  await click('[data-control="undo"]');assert(!data.matches.find(m=>m.id===match.id).timeline.at(-1).relatedPlayerId);
  await click('[data-control="undo"]');assert.equal(data.matches.find(m=>m.id===match.id).timeline.length,0);
  await click('[data-action="substitution"]');await click('[data-incoming="'+players[11].id+'"]');
  assert.equal(data.matches.find(m=>m.id===match.id).timeline.at(-1).type,'substitution');
  assert(await ui('return liveLineupProgress(fdmCurrent(),fdmTeam().clubId).onPitch.has('+JSON.stringify(players[11].id)+')'));
  await click('[data-control="clock-set"]');
  assert(await ui('return Boolean(document.querySelector(".fdm-time-dialog"))'),'Clock correction must use a styled dialog');
  await ui('document.querySelector("[data-time-entry]").value="45+2";');await click('[data-time-confirm]');
  await until('liveDisplaySeconds(liveClockFor(fdmCurrent()))===2820');
  await capture('direct-desktop',1920,1080);
  for(const [w,h] of [[1440,900],[1024,768],[768,1024]]){
    await capture('direct-'+w,w,h);
    const overflow=await ui('return document.documentElement.scrollWidth>window.innerWidth+1');assert(!overflow,'Horizontal overflow at '+w);report.push({view:'direct',width:w,horizontalOverflow:overflow});
  }
  await click('[data-control="add-event"]');
  await capture('formulaire',1440,900);
  await ui('document.querySelector("[data-edit-field=minute]").value="58";'
    + 'document.querySelector("[data-edit-field=type]").value="recovery";'
    + 'document.querySelector("[data-edit-field=player]").value=' + JSON.stringify(players[11].id) + ';');
  await click('[data-control="save-edit"]');
  const addedAction = data.matches.find(m=>m.id===match.id).timeline.at(-1);
  assert.equal(addedAction.type,'recovery','Chronology save without a note failed');
  assert.equal(addedAction.playerId,players[11].id);
  assert.equal(addedAction.minute,58);
  assert(await ui('return !document.querySelector(".fdm-edit-dialog") && document.querySelectorAll(".fdm-player").length>0'));
  await ui('page="players";render();page="facts";render();');assert(await ui('return document.querySelectorAll(".fdm-action").length===15'),'Remount failed');
  await click('[data-control="stop"]');
  assert(await ui('const clock = document.querySelector("[data-clock-value]"); return clock.textContent === "90:00" && getComputedStyle(clock).color === "rgb(180, 35, 45)";'), 'Finished match clock must display 90:00 in red');
  assert.equal(JSON.stringify(data.formations),originalFormations,'Saved formations changed');
  assert.deepEqual(errors,[],'Renderer errors');
  win.setContentSize(1280,800);
  await win.loadFile(path.join(root,'src','fdm.html'));await until('typeof fdmData!=="undefined"&&Boolean(fdmData)');
  assert(await ui('return !fdmEmbedded&&document.querySelectorAll(".fdm-action").length===15'),'Standalone tablet regressed');
  for(const [file,hash]of hashes)assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),hash,'Original data changed');
  fs.writeFileSync(path.join(output,'report.json'),JSON.stringify({passed:true,checks:['clock','goal and assist','undo twice','substitution','clock correction dialog','editor save without note','main shared data','remount','standalone tablet','saved formations unchanged','source files unchanged'],layouts:report},null,2));
  console.log('Faits de match: live, chronology, remount, standalone and source preservation verified.');win.destroy();app.quit();
}).catch(error=>{console.error(error);if(win&&!win.isDestroyed())win.destroy();app.exit(1);});
