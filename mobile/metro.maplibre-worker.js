/* global __dirname:readonly */

const transformer = require(
  require('expo/metro-config').getDefaultConfig(__dirname).transformer
    .babelTransformerPath
);

module.exports.transform = function transformModule(input) {
  // Keep the standalone MapLibre worker intact so Metro does not inject
  // references to helpers from the page bundle into the worker's scope.
  if (
    /[/\\]maplibre-gl[/\\]dist[/\\]maplibre-gl-csp-worker\.js$/.test(
      input.filename
    )
  ) {
    return transformer.transform({
      ...input,
      src: `export default ${JSON.stringify(input.src)};`,
    });
  }

  return transformer.transform(input);
};
