const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('paker', {
  open: (o) => ipcRenderer.invoke('open', o),
  saveAs: (name, data) => ipcRenderer.invoke('saveAs', name, data),
  write: (token, data) => ipcRenderer.invoke('write', token, data),
  net: (kind, host) => ipcRenderer.invoke('netRun', kind, host),
  site: (host) => ipcRenderer.invoke('siteInfo', host),
  netCancel: () => ipcRenderer.invoke('netCancel'),
  onNet: (cb) => { ipcRenderer.on('net-line', (_e, l) => { if (typeof cb === 'function') cb(l); }); },
});
contextBridge.exposeInMainWorld('pakerFolder', (a) => ipcRenderer.invoke('paker-folder', a));
