const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.transformer.babelTransformerPath =
  require.resolve('./metro.maplibre-worker');

module.exports = config;
