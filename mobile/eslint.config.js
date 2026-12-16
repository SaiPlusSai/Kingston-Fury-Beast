const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  { ignores: ['.expo/**', 'android/**', 'ios/**', 'dist*/**'] },
  expoConfig,
  {
    files: ['tests/**/*.js'],
    languageOptions: {
      globals: {
        afterEach: 'readonly',
        beforeEach: 'readonly',
        Buffer: 'readonly',
        expect: 'readonly',
        jest: 'readonly',
        require: 'readonly',
        test: 'readonly',
      },
    },
  },
]);
