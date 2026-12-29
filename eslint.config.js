import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules', 'dist', 'sito/js/librerie'] }, // le librerie sono di altri: ne risponde la loro impronta (scripts/check.mjs)
  js.configs.recommended,
  { rules: { 'no-unused-vars': ['error', { argsIgnorePattern: '^_' }], eqeqeq: 'error', 'no-var': 'error', 'prefer-const': 'error', 'no-implicit-globals': 'off' } },
  { files: ['sito/js/**/*.js'], languageOptions: { globals: globals.browser }, rules: { 'no-restricted-properties': ['error', { property: 'innerHTML', message: 'Niente HTML costruito da testo: usa h().' }, { property: 'outerHTML', message: 'Niente HTML costruito da testo.' }, { property: 'insertAdjacentHTML', message: 'Niente HTML costruito da testo.' }], 'no-restricted-globals': ['error', 'eval', 'event', 'name'] } },
  // La logica non sa niente dello schermo: gira uguale nel browser, su Android e nelle prove
  { files: ['sito/js/nucleo/**/*.js'], languageOptions: { globals: Object.fromEntries(Object.keys(globals.browser).filter((k) => ['document', 'window', 'localStorage', 'sessionStorage', 'location', 'history', 'navigator', 'indexedDB', 'alert'].includes(k)).map((k) => [k, 'off'])) }, rules: { 'no-restricted-imports': ['error', { patterns: ['../ui/*', '../dati/*', '../audio/*', '../rete/*', '../piattaforma/*', '../contesto.js'] }] } },
  { files: ['sito/sw.js'], languageOptions: { globals: globals.serviceworker } },
  { files: ['scripts/**/*.mjs', 'firebase/**/*.mjs', 'tests/**/*.{js,mjs}', 'eslint.config.js'], languageOptions: { globals: globals.node } },
];
