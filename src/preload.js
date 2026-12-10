const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('stadium', {
  appName: 'SR1 Foot',
  read: collection => ipcRenderer.invoke('data:read', collection),
  snapshot: () => ipcRenderer.invoke('data:snapshot'),
  write: (collection, records) => ipcRenderer.invoke('data:write', collection, records),
  updateTask: change => ipcRenderer.invoke('settings:update-task', change),
  copyText: text => ipcRenderer.invoke('clipboard:write-text', text),
  patchMatches: changes => ipcRenderer.invoke('match:patch', changes),
  matchEvent: (matchId, teamId, action) => ipcRenderer.invoke('match:event', { matchId, teamId, action }),
  liveMatch: (matchId, teamId, command) => ipcRenderer.invoke('match:live', { matchId, teamId, command }),
  onDataChanged: callback => ipcRenderer.on('data:changed', (_event, payload) => callback(payload)),
  openFdm: () => ipcRenderer.invoke('app:open-fdm'),
  saveImage: (category, dataUrl) => ipcRenderer.invoke('image:save', category, dataUrl),
  readImage: relativePath => ipcRenderer.invoke('image:read', relativePath),
  exportImage: (dataUrl, defaultName) => ipcRenderer.invoke('export:image', { dataUrl, defaultName }),
  exportPdf: defaultName => ipcRenderer.invoke('export:pdf', { defaultName }),
  exportBackup: () => ipcRenderer.invoke('backup:export'),
  backupInfo: () => ipcRenderer.invoke('backup:info'),
  deleteBackup: name => ipcRenderer.invoke('backup:delete', name),
  selectBackup: () => ipcRenderer.invoke('backup:select'),
  applyBackup: (token, mode) => ipcRenderer.invoke('backup:apply', { token, mode }),
  exportMobilePreparation: () => ipcRenderer.invoke('mobile:export-preparation'),
  quitApp: () => ipcRenderer.invoke('app:quit'),
  onNotification: callback => ipcRenderer.on('notification:add', (_event, payload) => callback(payload))
});
