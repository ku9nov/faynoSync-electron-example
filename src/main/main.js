const { app, BrowserWindow, Menu, dialog, ipcMain } = require('electron');
const os = require('os');
const path = require('path');
const fs = require('fs');
const { initFaynoSync } = require('@faynosync/electron');
const { version, app_name, channel, owner, baseURL, edgeURL, autoDownload } = require('./config.js');
const { startReporting } = require('./reports.js');

let mainWindow = null;

const updater = initFaynoSync({
  baseURL,
  edgeURL: edgeURL || undefined,
  owner,
  appName: app_name,
  version,
  channels: { stable: channel },
  autoDownload,
  allowDevChecks: !app.isPackaged,
  getWindow: () => mainWindow,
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

function createMenu() {
  const template = [
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
    { role: 'fileMenu' },
    { role: 'editMenu' },
    { role: 'viewMenu' },
    { label: 'Updates', submenu: updater.menuItems() },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

ipcMain.on('check-updates', () => {
  updater.checkForUpdates(true);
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
  createMenu();
  createWindow();
  startReporting(updater);
});
