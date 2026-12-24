import { defineConfig } from 'oxfmt';

/** The style the old biome.json formatted with. */
export default defineConfig({
  arrowParens: 'always',
  bracketSpacing: true,
  endOfLine: 'lf',
  jsxSingleQuote: false,
  printWidth: 100,
  semi: true,
  singleQuote: true,
  tabWidth: 2,
  trailingComma: 'all',
  useTabs: false,
  sortImports: { newlinesBetween: false },
  sortPackageJson: false,
  ignorePatterns: [
    'plans/**',
    'packages/styles/tokens.json',
    'packages/cli/templates/**',
    // Biome formatted none of these.
    '**/*.hbs',
    '**/*.html',
    '**/*.md',
    '**/*.toml',
    '**/*.yml',
    '**/*.yaml',
  ],
});
