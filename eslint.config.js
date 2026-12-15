import js from '@eslint/js';
import globals from 'globals';

// Revisión automática del código (npm run lint; también la hace npm test).
// Reglas recomendadas de ESLint y unas pocas más para evitar fallos típicos.

export default [
  { ignores: ['dist/', 'node_modules/', 'datos-galeria/'] },
  js.configs.recommended,
  {
    files: ['src/**/*.js', 'public/**/*.js'],
    languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: { ...globals.browser, __APP_VERSION__: 'readonly' } },
  },
  {
    files: ['public/sw.js'],
    languageOptions: { globals: { ...globals.serviceworker } },
  },
  {
    files: ['server/**/*.mjs', 'tests/**/*.mjs', '*.config.js'],
    languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: { ...globals.node } },
  },
  {
    // Lo que va dentro de page.evaluate() se ejecuta en el navegador.
    files: ['tests/**/*.mjs'],
    languageOptions: { globals: { ...globals.browser } },
  },
  {
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }],
      'no-var': 'error',
      'prefer-const': ['error', { destructuring: 'all' }],
      eqeqeq: ['error', 'smart'],
      'no-implicit-globals': 'error',
    },
  },
];
