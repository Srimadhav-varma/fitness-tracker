const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Block platform-specific files that cause bundling issues
config.resolver.blockList = [
  // Block Node.js-specific SQLite files from WatermelonDB
  /node_modules\/@nozbe\/watermelondb\/adapters\/sqlite\/sqlite-node\/.*/,
];

// Fix nanoid/non-secure resolution - add cjs extension
config.resolver.sourceExts = [
  'js',
  'jsx',
  'json',
  'ts',
  'tsx',
  'cjs',
  'mjs',
];

// Add wasm to asset extensions
config.resolver.assetExts = [...config.resolver.assetExts, 'wasm'];

// Force native platform resolution (avoid web-specific imports)
config.resolver.resolverMainFields = ['react-native', 'browser', 'main'];

module.exports = config;
