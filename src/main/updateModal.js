const { ipcMain, shell } = require('electron');
const { randomUUID } = require('crypto');

function createUpdateModal(getWindow) {
  let progress = null;

  function send(channel, payload) {
    getWindow()?.webContents.send(channel, payload);
  }

  function ask(view, payload = {}) {
    return new Promise((resolve) => {
      const win = getWindow();
      if (!win) return resolve(false);

      const { webContents } = win;
      const channel = `update-modal:answer:${randomUUID()}`;
      const settle = (answer) => {
        ipcMain.removeAllListeners(channel);
        win.removeListener('closed', dismiss);
        webContents.removeListener('did-start-loading', dismiss);
        resolve(answer);
      };
      const dismiss = () => settle(false);

      ipcMain.once(channel, (_event, answer) => settle(answer === true));
      // A closed or reloaded window can no longer answer, and the updater waits until it gets one.
      win.once('closed', dismiss);
      webContents.once('did-start-loading', dismiss);
      send('update-modal:ask', { channel, view, payload });
    });
  }

  function start({ version, critical }) {
    progress = { version, critical, percent: 0, transferred: 0, total: 0, bytesPerSecond: 0 };
    send('update-modal:progress', { ...progress, open: true });
  }

  function update(values) {
    progress = { ...progress, ...values };
    send('update-modal:progress', progress);
  }

  const dialogs = {
    confirmDownload: async (info) => {
      const accepted = await ask('download', info);
      if (accepted) start(info);
      return accepted;
    },
    confirmInstall: (context) => ask('install', context),
    confirmManualDownload: (info) => ask('manual', info),
    upToDate: async (context) => {
      await ask('upToDate', context);
    },
    busy: async ({ phase }) => {
      if (phase === 'download') send('update-modal:progress', { ...progress, open: true });
      else await ask('busy');
    },
    error: async ({ error, phase, manualDownloadUrl }) => {
      const accepted = await ask('error', { message: error.message, phase, manualDownloadUrl });
      if (accepted && manualDownloadUrl) await shell.openExternal(manualDownloadUrl);
    },
  };

  return { dialogs, start, update };
}

module.exports = { createUpdateModal };
