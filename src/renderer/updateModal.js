const { ipcRenderer } = require('electron');

const $ = (id) => document.getElementById(id);
const modal = $('updateModal');
const accept = $('updateModalAccept');
const dismiss = $('updateModalDismiss');

const VIEWS = {
  download: ({ version, currentVersion, changelog }) => ({
    title: `Version ${version} is available`,
    text: `You have ${currentVersion}. You can keep working while it downloads.`,
    changelog,
    accept: 'Download',
    dismiss: 'Later',
  }),
  install: ({ version, critical }) => ({
    title: critical ? `Critical update ${version} is ready` : `Version ${version} is ready`,
    text: 'Restart to install it now, or it will be installed when you quit.',
    critical,
    accept: 'Restart now',
    dismiss: 'Later',
  }),
  manual: ({ changelog }) => ({
    title: 'A new version is available',
    text: 'This release has to be installed by hand. The installer opens in your browser.',
    changelog,
    accept: 'Download installer',
    dismiss: 'Later',
  }),
  upToDate: ({ version }) => ({
    title: "You're up to date",
    text: `Version ${version} is the latest one.`,
    dismiss: 'Close',
  }),
  busy: () => ({
    title: 'Already checking for updates',
    text: 'The result will show up here in a moment.',
    dismiss: 'Close',
  }),
  error: ({ message, phase, manualDownloadUrl }) => ({
    title: phase === 'download' ? 'The update could not be downloaded' : 'Could not check for updates',
    text: message,
    accept: manualDownloadUrl ? 'Download installer' : undefined,
    dismiss: 'Close',
  }),
};

let answerChannel = null;

function answer(value) {
  if (!answerChannel) return;
  ipcRenderer.send(answerChannel, value);
  answerChannel = null;
}

function render(view) {
  $('updateModalTitle').textContent = view.title;
  $('updateModalText').textContent = view.text;
  // The window has nodeIntegration, so the changelog must never be inserted as HTML.
  $('updateModalChangelog').textContent = view.changelog ?? '';
  $('updateModalChangelog').hidden = !view.changelog;
  $('updateModalProgress').hidden = !view.progress;
  modal.classList.toggle('critical', view.critical === true);
  accept.textContent = view.accept ?? '';
  accept.hidden = !view.accept;
  dismiss.textContent = view.dismiss;
  if (!modal.open) modal.showModal();
  (view.accept ? accept : dismiss).focus();
}

const megabytes = (bytes) => (bytes / 1024 / 1024).toFixed(1);

ipcRenderer.on('update-modal:ask', (_event, { channel, view, payload }) => {
  answer(false);
  answerChannel = channel;
  render(VIEWS[view](payload));
});

ipcRenderer.on('update-modal:progress', (_event, { version, critical, percent, transferred, total, bytesPerSecond, open }) => {
  if (open) {
    answer(false);
    render({
      title: critical ? `Downloading critical update ${version}` : `Downloading version ${version}`,
      text: 'You can hide this window, the download will continue.',
      critical,
      progress: true,
      dismiss: 'Hide',
    });
  }
  $('updateModalBar').value = percent;
  $('updateModalStats').textContent = total
    ? `${Math.round(percent)}%, ${megabytes(transferred)} of ${megabytes(total)} MB, ${megabytes(bytesPerSecond)} MB/s`
    : 'Starting…';
});

accept.addEventListener('click', () => {
  answer(true);
  modal.close();
});
dismiss.addEventListener('click', () => modal.close());
// Also covers Esc, which closes the dialog without a click.
modal.addEventListener('close', () => answer(false));
