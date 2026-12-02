const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('stadium', {
  appName: 'SR1 Foot',
  read: collection => ipcRenderer.invoke('data:read', collection),
  write: (collection, records) => ipcRenderer.invoke('data:write', collection, records),
  saveImage: (category, dataUrl) => ipcRenderer.invoke('image:save', category, dataUrl),
  readImage: relativePath => ipcRenderer.invoke('image:read', relativePath),
  exportImage: (dataUrl, defaultName) => ipcRenderer.invoke('export:image', { dataUrl, defaultName }),
  exportPdf: defaultName => ipcRenderer.invoke('export:pdf', { defaultName }),
  exportBackup: () => ipcRenderer.invoke('backup:export'),
  selectBackup: () => ipcRenderer.invoke('backup:select'),
  applyBackup: (token, mode) => ipcRenderer.invoke('backup:apply', { token, mode }),
  updateInfo: () => ipcRenderer.invoke('update:info'),
  checkUpdate: () => ipcRenderer.invoke('update:check'),
  prepareUpdate: () => ipcRenderer.invoke('update:prepare'),
  onNotification: callback => ipcRenderer.on('notification:add', (_event, payload) => callback(payload))
});
