const { ipcRenderer } = require('electron');
require('./updateModal.js');

// Update title
document.getElementById('title').textContent = document.title;

// Handle check updates button
document.getElementById('checkUpdateBtn').addEventListener('click', () => {
  ipcRenderer.send('check-updates');
});

// Handle settings button
document.getElementById('settingsBtn').addEventListener('click', () => {
  ipcRenderer.send('open-settings');
});
