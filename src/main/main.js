const { app, BrowserWindow, Menu, dialog, ipcMain } = require('electron');
const os = require('os');
const path = require('path');
const fs = require('fs');
const { initFaynoSync } = require('@faynosync/electron');
const { version, app_name, channel, betaChannel, owner, baseURL, edgeURL, downloadToken, autoDownload, checkOnStartup } = require('./config.js');
const { startReporting } = require('./reports.js');
const { createUpdateModal } = require('./updateModal.js');

let mainWindow = null;
let startedFromButton = false;
let useModal = false;

const updateModal = createUpdateModal(() => mainWindow);

// The "Check for Updates" button in the window shows our own modal through the `dialogs` hooks.
// The app menu, startup and focus checks keep the native dialogs of the package.
// The package reads these options every time it needs them, so getters can switch the UI per check.
const updater = initFaynoSync({
  baseURL,
  edgeURL: edgeURL || undefined,
  downloadToken: downloadToken || undefined,
  owner,
  appName: app_name,
  version,
  channels: { stable: channel, beta: betaChannel || undefined },
  get autoDownload() {
    return useModal ? false : autoDownload;
  },
  get showProgressBar() {
    return !useModal;
  },
  get dialogs() {
    return useModal ? updateModal.dialogs : undefined;
  },
  checkOnStartup,
  allowDevChecks: !app.isPackaged,
  showChangelog: false,
  getWindow: () => mainWindow,
});

updater.on('checking', () => {
  useModal = startedFromButton;
});
updater.on('update-available', (info) => {
  // Critical updates download without asking, so confirmDownload never opens the progress view for them.
  if (useModal && info.critical && info.downloadable) updateModal.start(info);
});
updater.on('download-progress', (progress) => {
  if (useModal) updateModal.update(progress);
});

function getLinuxDistributionFamily() {
  let distroFamily = 'Linux';
  try {
    const releaseInfo = fs.readFileSync('/etc/os-release', 'utf8');
    const match = releaseInfo.match(/^ID(?:_LIKE)?=(.*)$/m);
    if (match) {
      const idLike = match[1].trim().toLowerCase();
      if (idLike.includes('rhel') || idLike.includes('fedora') || idLike.includes('centos')) {
        distroFamily = 'RHEL';
      } else if (idLike.includes('debian') || idLike.includes('ubuntu') || idLike.includes('kali')) {
        distroFamily = 'Debian';
      }
    }
  } catch (err) {
    console.error('Error getting Linux distribution family:', err);
  }
  return distroFamily;
}

function createWindow() {
  let osName = os.platform();
  let pcArch = os.arch();
  if (osName === 'linux') {
    osName = getLinuxDistributionFamily();
  }
  const title = `${app_name} - v${version} (${osName}-${pcArch})`;

  mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    minWidth: 600,
    minHeight: 400,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  mainWindow.setTitle(title);
  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

  mainWindow.webContents.on('did-finish-load', () => {
    mainWindow.webContents.executeJavaScript(`
      window.version = "${version}";
      document.getElementById('version').textContent = 'v${version}';
    `);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

ipcMain.on('check-updates', () => {
  // 'checking' is emitted synchronously, before checkForUpdates returns its promise.
  startedFromButton = true;
  updater.checkForUpdates(true);
  startedFromButton = false;
});

ipcMain.on('open-settings', () => {
  dialog.showMessageBox({
    type: 'info',
    title: 'Settings',
    message: 'This is a Hello World example application — what did you expect to see here?',
    buttons: ['OK']
  });
});

app.whenReady().then(() => {
  Menu.setApplicationMenu(Menu.buildFromTemplate(updater.menuTemplate()));
  createWindow();
  startReporting(updater);
});
