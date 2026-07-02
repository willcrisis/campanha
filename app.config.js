// Single source of truth for version: package.json.
// Expo passes the static app.json in as `config`; we override version.
const { version } = require('./package.json');

module.exports = ({ config }) => ({ ...config, version });
