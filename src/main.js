const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const crypto = require('node:crypto');

const projectRoot = app.getAppPath();
const dataDirectory = path.join(projectRoot, 'data');
const imageDirectory = path.join(projectRoot, 'img');
const dataFiles = { players: 'players.json', matches: 'matches.json', clubs: 'clubs.json', settings: 'settings.json', teams: 'teams.json', formations: 'formations.json', seasons: 'seasons.json', standings: 'standings.json' };
const pendingImports = new Map();

function filenameSlug(value, fallback = 'export') {
  const clean = String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').replace(/-+/g, '-');
  return clean || fallback;
}
function fileTimestamp(value = new Date()) {
  const pad = number => String(number).padStart(2, '0');
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}_${pad(value.getHours())}-${pad(value.getMinutes())}-${pad(value.getSeconds())}`;
}
function safeDefaultName(name, fallback, extension) {
  let value = path.basename(String(name || fallback)).replace(/[<>:"/\\|?*\x00-\x1F]/g, '-').replace(/[. ]+$/g, '').slice(0, 190);
  if (!value.toLowerCase().endsWith(extension.toLowerCase())) value += extension;
  if (!/\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}/.test(value)) value = `${value.slice(0, -extension.length)}-${fileTimestamp()}${extension}`;
  return value;
}
async function uniqueFilePath(requestedPath) {
  const extension = requestedPath.toLowerCase().endsWith('.stadium.json') ? requestedPath.slice(-13) : path.extname(requestedPath), stem = requestedPath.slice(0, -extension.length);
  let candidate = requestedPath, index = 2;
  while (true) {
    try { await fs.access(candidate);candidate = `${stem}-${index++}${extension}`; }
    catch (error) { if (error.code === 'ENOENT') return candidate;throw error; }
  }
}

function validBundle(bundle) {
  if (!bundle || bundle.format !== 'stadium-club-transfer' || bundle.version !== 1 || !bundle.data || !Array.isArray(bundle.assets)) throw new Error('Ce fichier n’est pas une sauvegarde SR1 Foot reconnue.');
  for (const key of Object.keys(dataFiles)) if (!Array.isArray(bundle.data[key])) {
    if (key === 'teams' || key === 'formations' || key === 'seasons' || key === 'standings') bundle.data[key] = [];
    else throw new Error(`La collection ${key} est absente ou invalide.`);
  }
  const safeAsset = /^img\/(?:club|joueurs|application)\/[\w.-]+\.(?:png|jpe?g|webp)$/i;
  let totalBytes = 0;
  for (const asset of bundle.assets) {
    if (!asset || typeof asset.path !== 'string' || !safeAsset.test(asset.path) || typeof asset.base64 !== 'string' || !/^[A-Za-z0-9+/]*={0,2}$/.test(asset.base64)) throw new Error('Une image de la sauvegarde est invalide.');
    const byteLength = Buffer.from(asset.base64, 'base64').length;
    if (!byteLength || byteLength > 12 * 1024 * 1024) throw new Error('Une image dépasse 12 Mo ou est vide.');
    totalBytes += byteLength;
  }
  if (totalBytes > 250 * 1024 * 1024) throw new Error('La sauvegarde dépasse la limite de 250 Mo.');
  return true;
}

async function readCollection(collection) {
  const filename = dataFiles[collection];
  try {
    const parsed = JSON.parse(await fs.readFile(path.join(dataDirectory, filename), 'utf8'));
    if (!Array.isArray(parsed)) throw new Error(`Le fichier ${filename} n’est pas une liste JSON.`);
    return parsed;
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

async function collectImageAssets(directory = imageDirectory) {
  const assets = [];
  const extensions = new Set(['.png', '.jpg', '.jpeg', '.webp']);
  async function walk(folder) {
    let entries;
    try { entries = await fs.readdir(folder, { withFileTypes: true }); }
    catch (error) { if (error.code === 'ENOENT') return; throw error; }
    for (const entry of entries) {
      const fullPath = path.join(folder, entry.name);
      if (entry.isDirectory()) await walk(fullPath);
      else if (entry.isFile() && extensions.has(path.extname(entry.name).toLowerCase())) {
        const relative = path.relative(projectRoot, fullPath).replace(/\\/g, '/');
        if (!/^img\/(?:club|joueurs|application)\/[\w.-]+\.(?:png|jpe?g|webp)$/i.test(relative)) continue;
        const bytes = await fs.readFile(fullPath);
        assets.push({ path: relative, base64: bytes.toString('base64') });
      }
    }
  }
  await walk(directory);
  return assets;
}

function mergeRecords(current, incoming) {
  const records = new Map(current.filter(item => item && item.id).map(item => [item.id, item]));
  const withoutId = current.filter(item => !item?.id);
  for (const item of incoming) {
    if (item && item.id) records.set(item.id, item);
    else withoutId.push(item);
  }
  return [...records.values(), ...withoutId];
}

ipcMain.handle('data:read', async (_event, collection) => {
  const filename = dataFiles[collection];
  if (!filename) throw new Error('Collection de données inconnue.');
  await fs.mkdir(dataDirectory, { recursive: true });
  try {
    const content = await fs.readFile(path.join(dataDirectory, filename), 'utf8');
    const parsed = JSON.parse(content);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
});

ipcMain.handle('data:write', async (_event, collection, records) => {
  const filename = dataFiles[collection];
  if (!filename || !Array.isArray(records)) throw new Error('Données invalides.');
  await fs.mkdir(dataDirectory, { recursive: true });
  const destination = path.join(dataDirectory, filename);
  const temporary = `${destination}.tmp`;
  await fs.writeFile(temporary, `${JSON.stringify(records, null, 2)}\n`, 'utf8');
  await fs.rename(temporary, destination);
  return true;
});

ipcMain.handle('app:quit', () => { app.quit(); return true; });

const manualBackupDirectory = path.join(projectRoot, 'sauvegarde', 'manuelles');

async function availableDiskBytes(directory) {
  try {
    await fs.mkdir(directory, { recursive: true });
    const stats = await fs.statfs(directory);
    return Number(BigInt(stats.bavail) * BigInt(stats.bsize));
  } catch {
    return null;
  }
}

async function listManualBackups() {
  await fs.mkdir(manualBackupDirectory, { recursive: true });
  const entries = await fs.readdir(manualBackupDirectory, { withFileTypes: true });
  const backups = await Promise.all(entries
    .filter(entry => entry.isFile() && /^SR1-Foot-.*\.stadium\.json$/i.test(entry.name))
    .map(async entry => {
      const stats = await fs.stat(path.join(manualBackupDirectory, entry.name));
      return { name: entry.name, sizeBytes: stats.size, modifiedAt: stats.mtime.toISOString() };
    }));
  return backups.sort((left, right) => right.modifiedAt.localeCompare(left.modifiedAt));
}

ipcMain.handle('backup:info', async () => ({
  directory: manualBackupDirectory,
  freeBytes: await availableDiskBytes(manualBackupDirectory),
  backups: await listManualBackups()
}));

ipcMain.handle('backup:delete', async (_event, name) => {
  if (typeof name !== 'string' || path.basename(name) !== name || !/^SR1-Foot-.*\.stadium\.json$/i.test(name)) throw new Error('Nom de sauvegarde invalide.');
  const destination = path.join(manualBackupDirectory, name);
  try { await fs.unlink(destination); }
  catch (error) { if (error.code === 'ENOENT') throw new Error('Cette sauvegarde n’existe plus.'); throw error; }
  return { deleted: true, name, freeBytes: await availableDiskBytes(manualBackupDirectory), backups: await listManualBackups() };
});

ipcMain.handle('backup:export', async event => {
  const now = new Date();
  const bundle = {
    format: 'stadium-club-transfer',
    version: 1,
    exportedAt: now.toISOString(),
    data: {
      players: await readCollection('players'),
      matches: await readCollection('matches'),
      clubs: await readCollection('clubs'),
      settings: await readCollection('settings'),
      teams: await readCollection('teams'),
      formations: await readCollection('formations'),
      seasons: await readCollection('seasons'),
      standings: await readCollection('standings')
    },
    assets: await collectImageAssets()
  };
  const settings=bundle.data.settings[0]||{},team=bundle.data.teams.find(item=>item.id===settings.activeTeamId),seasonId=settings.activeSeasons?.[team?.id],season=bundle.data.seasons.find(item=>item.id===seasonId);
  const backupName=safeDefaultName('',`SR1-Foot-sauvegarde-${filenameSlug(team?.name,'equipe')}-${filenameSlug(season?.name,'saison-initiale')}-${fileTimestamp()}.stadium.json`,'.stadium.json');
  const bytes=Buffer.from(`${JSON.stringify(bundle)}\n`,'utf8');
  const freeBefore=await availableDiskBytes(manualBackupDirectory),safetyMargin=50*1024*1024;
  if(freeBefore!==null&&freeBefore<bytes.length+safetyMargin)throw new Error('Espace insuffisant pour créer la sauvegarde. Libère de la place sur le disque ou la clé USB.');
  const destination=await uniqueFilePath(path.join(manualBackupDirectory,backupName));
  const temporary = `${destination}.tmp`;
  await fs.writeFile(temporary, bytes);
  await fs.rename(temporary, destination);
  const remainingBytes=freeBefore===null?null:Math.max(0,freeBefore-bytes.length),lowSpace=remainingBytes!==null&&remainingBytes<500*1024*1024;
  event.sender.send('notification:add', { type: lowSpace?'warning':'success', title: 'Sauvegarde terminée', message: lowSpace?`La sauvegarde est créée, mais l’espace restant est faible sur ce support.`:`${path.basename(destination)} a été créé automatiquement.`, page: 'settings' });
  return { canceled: false, filePath: destination, directory: manualBackupDirectory, sizeBytes: bytes.length, remainingBytes, lowSpace, counts: Object.fromEntries(Object.entries(bundle.data).map(([key, value]) => [key, value.length])), images: bundle.assets.length };
});

ipcMain.handle('backup:select', async event => {
  const owner = BrowserWindow.fromWebContents(event.sender);
  const result = await dialog.showOpenDialog(owner, {
    title: 'Choisir une sauvegarde SR1 Foot',
    properties: ['openFile'],
    filters: [{ name: 'Transfert SR1 Foot', extensions: ['json'] }]
  });
  if (result.canceled || !result.filePaths[0]) return { canceled: true };
  const filePath = result.filePaths[0];
  const stats = await fs.stat(filePath);
  if (stats.size > 350 * 1024 * 1024) throw new Error('Le fichier dépasse la limite de 350 Mo.');
  let bundle;
  try { bundle = JSON.parse(await fs.readFile(filePath, 'utf8')); }
  catch { throw new Error('Impossible de lire ce fichier JSON.'); }
  validBundle(bundle);
  const token = crypto.randomUUID();
  pendingImports.set(token, bundle);
  const expiry = setTimeout(() => pendingImports.delete(token), 15 * 60 * 1000);
  expiry.unref?.();
  return {
    canceled: false,
    token,
    exportedAt: bundle.exportedAt || '',
    counts: Object.fromEntries(Object.entries(bundle.data).map(([key, value]) => [key, value.length])),
    images: bundle.assets.length
  };
});

ipcMain.handle('backup:apply', async (event, { token, mode } = {}) => {
  if (!['merge', 'replace'].includes(mode)) throw new Error('Choisis une méthode d’importation valide.');
  const bundle = pendingImports.get(token);
  if (!bundle) throw new Error('La sélection a expiré. Choisis à nouveau le fichier de transfert.');
  validBundle(bundle);
  const nextData = {};
  for (const key of Object.keys(dataFiles)) {
    if (mode === 'replace') nextData[key] = bundle.data[key];
    else if (key === 'settings') {
      const currentSettings = await readCollection(key);
      nextData[key] = [{ ...(currentSettings[0] || {}), ...(bundle.data[key][0] || {}) }];
    } else nextData[key] = mergeRecords(await readCollection(key), bundle.data[key]);
  }
  for (const asset of bundle.assets) {
    const destination = path.resolve(projectRoot, asset.path);
    if (!destination.startsWith(`${projectRoot}${path.sep}`)) throw new Error('Chemin d’image non autorisé.');
    await fs.mkdir(path.dirname(destination), { recursive: true });
    await fs.writeFile(destination, Buffer.from(asset.base64, 'base64'));
  }
  await fs.mkdir(dataDirectory, { recursive: true });
  for (const [key, filename] of Object.entries(dataFiles)) {
    const destination = path.join(dataDirectory, filename);
    const temporary = `${destination}.import.tmp`;
    await fs.writeFile(temporary, `${JSON.stringify(nextData[key], null, 2)}\n`, 'utf8');
    await fs.rename(temporary, destination);
  }
  pendingImports.delete(token);
  event.sender.send('notification:add', { type: 'success', title: 'Transfert importé', message: mode === 'replace' ? 'Les données locales ont été remplacées avec succès.' : 'Les données du transfert ont été fusionnées avec succès.', page: 'settings' });
  return { counts: Object.fromEntries(Object.entries(nextData).map(([key, value]) => [key, value.length])), images: bundle.assets.length };
});

ipcMain.handle('image:save', async (_event, category, dataUrl) => {
  const folders = { clubs: 'club', players: 'joueurs', settings: 'application' };
  const folder = folders[category];
  if (!folder || typeof dataUrl !== 'string') throw new Error('Image invalide.');
  const match = dataUrl.match(/^data:image\/(png|jpeg|webp);base64,([\s\S]+)$/i);
  if (!match) throw new Error('Format image non pris en charge.');
  const bytes = Buffer.from(match[2], 'base64');
  if (!bytes.length || bytes.length > 2 * 1024 * 1024) throw new Error('L’image doit faire 2 Mo maximum.');
  const extension = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
  const relative = path.join('img', folder, `${crypto.randomUUID()}.${extension}`).replace(/\\/g, '/');
  const destination = path.join(projectRoot, relative);
  await fs.mkdir(path.dirname(destination), { recursive: true });
  await fs.writeFile(destination, bytes);
  return relative;
});

ipcMain.handle('export:image', async (event, { dataUrl, defaultName = 'SR1-Foot-stats.png' } = {}) => {
  const match = typeof dataUrl === 'string' ? dataUrl.match(/^data:image\/png;base64,([\s\S]+)$/i) : null;
  if (!match) throw new Error('Image PNG invalide.');
  const bytes = Buffer.from(match[1], 'base64');
  if (!bytes.length || bytes.length > 30 * 1024 * 1024) throw new Error('L’image générée dépasse la taille autorisée.');
  const owner = BrowserWindow.fromWebContents(event.sender);
  const suggested=safeDefaultName(defaultName,`SR1-Foot-image-${fileTimestamp()}.png`,'.png');
  const result = await dialog.showSaveDialog(owner, { title: 'Enregistrer l’image', defaultPath: suggested, filters: [{ name: 'Image PNG', extensions: ['png'] }] });
  if (result.canceled || !result.filePath) return { canceled: true };
  const destination=await uniqueFilePath(result.filePath);
  await fs.writeFile(destination, bytes);
  event.sender.send('notification:add', { type: 'success', title: 'Image créée', message: `Le fichier ${path.basename(destination)} a été enregistré.` });
  return { canceled: false, filePath: destination };
});

ipcMain.handle('image:read', async (_event, relativePath) => {
  if (typeof relativePath !== 'string' || !/^img\/(?:club|joueurs|application)\/[\w.-]+\.(?:png|jpe?g|webp)$/i.test(relativePath)) return '';
  try {
    const bytes = await fs.readFile(path.join(projectRoot, relativePath));
    const extension = path.extname(relativePath).toLowerCase();
    const mime = extension === '.jpg' || extension === '.jpeg' ? 'image/jpeg' : extension === '.webp' ? 'image/webp' : 'image/png';
    return `data:${mime};base64,${bytes.toString('base64')}`;
  } catch (error) {
    if (error.code === 'ENOENT') return '';
    throw error;
  }
});

ipcMain.handle('export:pdf', async (event, { defaultName = 'SR1-Foot-stats.pdf' } = {}) => {
  const owner = BrowserWindow.fromWebContents(event.sender);
  const suggested=safeDefaultName(defaultName,`SR1-Foot-document-${fileTimestamp()}.pdf`,'.pdf');
  const result = await dialog.showSaveDialog(owner, { title: 'Créer un PDF', defaultPath: suggested, filters: [{ name: 'Document PDF', extensions: ['pdf'] }] });
  if (result.canceled || !result.filePath) return { canceled: true };
  const pdf = await event.sender.printToPDF({ pageSize: 'A4', landscape: true, printBackground: true, marginsType: 0, preferCSSPageSize: true });
  const destination=await uniqueFilePath(result.filePath);
  await fs.writeFile(destination, pdf);
  event.sender.send('notification:add', { type: 'success', title: 'PDF créé', message: `Le document ${path.basename(destination)} a été enregistré.` });
  return { canceled: false, filePath: destination };
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1440, height: 920, minWidth: 760, minHeight: 600,
    autoHideMenuBar: false,
    backgroundColor: '#f4f6fa',
    title: 'SR1 Foot — Gestion football',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false }
  });
  win.loadFile(path.join(__dirname, 'index.html'));
}
app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
