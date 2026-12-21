require('dotenv').config();

const hasAppleCreds = Boolean(
  process.env.APPLE_ID &&
    process.env.APPLE_APP_SPECIFIC_PASSWORD &&
    process.env.APPLE_TEAM_ID
);

module.exports = {
  appId: 'com.faynosync.electronexample',
  productName: 'FaynoSync',
  files: ['src/**/*', 'package.json'],
  extraMetadata: {
    faynosync: {
      appName: process.env.APP_NAME,
      version: process.env.VERSION,
      channel: process.env.CHANNEL,
      betaChannel: process.env.BETA_CHANNEL,
      owner: process.env.OWNER,
      baseURL: process.env.BASE_URL,
      edgeURL: process.env.EDGE_URL,
      downloadToken: process.env.DOWNLOAD_TOKEN,
      reportKey: process.env.REPORT_KEY,
      autoDownload: process.env.AUTO_DOWNLOAD,
    },
  },
  directories: {
    buildResources: 'assets',
  },
  afterAllArtifactBuild: 'scripts/notarize-artifacts.cjs',
  mac: {
    target: ['dmg', 'zip'],
    hardenedRuntime: true,
    gatekeeperAssess: false,
    entitlements: 'build/entitlements.mac.plist',
    entitlementsInherit: 'build/entitlements.mac.plist',
    notarize: hasAppleCreds ? { teamId: process.env.APPLE_TEAM_ID } : false,
  },
  dmg: {
    sign: true,
  },
  win: {
    target: [
      { target: 'nsis', arch: ['x64'] },
      { target: 'zip', arch: ['x64'] },
    ],
  },
  nsis: {
    artifactName: '${productName}-Setup-${version}.${ext}',
  },
  linux: {
    target: ['AppImage', 'deb'],
  },
};
