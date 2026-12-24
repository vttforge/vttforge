import { defineConfig } from 'oxlint';

/**
 * The lint of this repository, as close to Biome's recommended set as `bun lint`
 * gets. It does not touch `packages/cli/lint/vttforge-biome.json`, which is what
 * `vttforge lint` runs in other people's projects.
 *
 * Not on: the JSX rules of the set (there is no JSX here) and the rules that
 * need type information, which `bun lint` only runs with `--type-aware`.
 */
export default defineConfig({
  categories: { correctness: 'error', suspicious: 'error' },
  env: { browser: true, es2024: true, node: true },
  // `.gitignore` covers dist, coverage, node_modules and the local agent files.
  ignorePatterns: ['**/.vitepress/**/cache/**', 'plans/**', 'packages/cli/templates/**'],
  options: { reportUnusedDisableDirectives: 'error' },
  rules: {
    // Biome recommended rules that oxlint files under other categories.
    'array-callback-return': ['error', { checkForEach: true }],
    'default-case-last': 'error',
    eqeqeq: ['error', 'always', { null: 'ignore' }],
    'func-style': ['error', 'declaration', { allowArrowFunctions: true }],
    'no-array-constructor': 'error',
    'no-case-declarations': 'error',
    'no-cond-assign': ['error', 'always'],
    'no-constructor-return': 'error',
    'no-dupe-args': 'error',
    'no-empty': 'error',
    'no-extra-label': 'error',
    'no-fallthrough': 'error',
    'no-inner-declarations': 'error',
    'no-label-var': 'error',
    'no-labels': ['error', { allowLoop: true }],
    'no-lone-blocks': 'error',
    'no-octal-escape': 'error',
    'no-proto': 'error',
    'no-prototype-builtins': 'error',
    'no-redeclare': 'error',
    'no-regex-spaces': 'error',
    'no-restricted-globals': ['error', 'isFinite', 'isNaN'],
    'no-return-assign': 'error',
    'no-script-url': 'error',
    'no-self-compare': 'error',
    'no-sequences': 'error',
    'no-template-curly-in-string': 'error',
    'no-undef-init': 'error',
    'no-unneeded-ternary': 'error',
    // Biome let a function be called above its declaration.
    'no-use-before-define': ['error', { functions: false }],
    'no-useless-catch': 'error',
    'no-useless-computed-key': 'error',
    'no-useless-constructor': 'error',
    'no-useless-rename': 'error',
    'no-var': 'error',
    'oxc/no-accumulating-spread': 'error',
    'oxc/no-const-enum': 'error',
    'prefer-arrow-callback': 'error',
    'prefer-const': 'error',
    'prefer-exponentiation-operator': 'error',
    'prefer-numeric-literals': 'error',
    'prefer-regex-literals': 'error',
    'prefer-rest-params': 'error',
    'prefer-template': 'error',
    radix: 'error',
    strict: ['error', 'never'],
    'typescript/adjacent-overload-signatures': 'error',
    'typescript/ban-ts-comment': 'error',
    'typescript/no-empty-interface': 'error',
    'typescript/no-empty-object-type': 'error',
    'typescript/no-explicit-any': 'error',
    'typescript/no-invalid-void-type': 'error',
    'typescript/no-non-null-assertion': 'error',
    'typescript/no-unsafe-function-type': 'error',
    'typescript/prefer-literal-enum-member': 'error',
    'typescript/prefer-namespace-keyword': 'error',
    'unicorn/new-for-builtins': 'error',
    'unicorn/no-document-cookie': 'error',
    'unicorn/no-this-assignment': 'error',
    'unicorn/no-useless-switch-case': 'error',
    'unicorn/prefer-array-flat': 'error',
    'unicorn/prefer-array-flat-map': 'error',
    'unicorn/prefer-array-index-of': 'error',
    'unicorn/prefer-date-now': 'error',
    'unicorn/prefer-dom-node-text-content': 'error',
    'unicorn/prefer-math-min-max': 'error',
    // Turned on by hand in the old biome.json.
    'no-console': ['warn', { allow: ['error', 'warn'] }],
    'typescript/consistent-type-imports': 'error',
    'unicorn/prefer-node-protocol': 'error',
    // An empty class is a stand-in for a Foundry base class, as Biome allowed.
    'typescript/no-extraneous-class': ['error', { allowEmpty: true }],

    // In oxlint's `suspicious`, with nothing like it in Biome's recommended set.
    // Foundry's own API is full of `_prepareContext` and friends.
    'no-underscore-dangle': 'off',
    'no-shadow': 'off',
    // Its fix adds `cause` to errors that the published packages throw.
    'preserve-caught-error': 'off',
    'unicorn/consistent-function-scoping': 'off',
    // Its fix is `toSorted` and `toReversed` (ES2023).
    'unicorn/no-array-reverse': 'off',
    'unicorn/no-array-sort': 'off',
    // `export {}` is what makes a `.d.ts` with `declare global` a module.
    'unicorn/require-module-specifiers': 'off',
  },
  overrides: [
    {
      files: ['**/__tests__/**'],
      rules: {
        'no-template-curly-in-string': 'off',
        'typescript/no-extraneous-class': 'off',
      },
    },
    {
      files: ['scripts/**', 'apps/*/scripts/**'],
      rules: { 'no-console': 'off' },
    },
  ],
});
