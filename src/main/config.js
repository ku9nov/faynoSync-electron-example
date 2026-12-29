require('dotenv').config();
const packageJson = require('../../package.json');
const baked = packageJson.faynosync || {};

module.exports = {
  app_name: process.env.APP_NAME || baked.appName || packageJson.name,
  version: process.env.VERSION || baked.version || packageJson.version,
  channel: process.env.CHANNEL || baked.channel || "nightly",
  betaChannel: process.env.BETA_CHANNEL || baked.betaChannel || "",
  owner: process.env.OWNER || baked.owner || "admin",
  baseURL: process.env.BASE_URL || baked.baseURL || "http://localhost:9000",
  edgeURL: process.env.EDGE_URL || baked.edgeURL || "",
  downloadToken: process.env.DOWNLOAD_TOKEN || baked.downloadToken || "",
  reportKey: process.env.REPORT_KEY || baked.reportKey || "",
  reportIntervalMs: Number(process.env.REPORT_INTERVAL_MS) || 60000,
  checkOnStartup: process.env.CHECK_ON_STARTUP !== "false",
  autoDownload: String(process.env.AUTO_DOWNLOAD ?? baked.autoDownload ?? "true") !== "false",
};