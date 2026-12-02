/**
 * Style Dictionary 4 config for @vttforge/styles.
 *
 * Reads tokens.json (W3C DTCG format) and emits dist/tokens.css inside
 * @layer vttforge.tokens:
 *
 *   :root                  — Forge default (dark, warm, ember accent)
 *   [data-theme="light"]   — Forge light overrides (color.light-mode group)
 *   .theme-light, .theme-dark, [data-theme="foundry"]
 *                          — Follow the theme Foundry marks on the page
 *
 * The Foundry blocks come from the same color.light-mode group as the light
 * block, so the light palette has one source. Only the list of Foundry
 * variables below is hand-written.
 */

import StyleDictionary from 'style-dictionary';

// Foundry's own variables that carry a value on a sheet. Text and the two
// font stacks come from Foundry; everything else comes from the Forge palette
// that matches Foundry's theme (generated in the format below).
const FOUNDRY_TEXT = [
  ['text', '--color-text-primary'],
  ['text-muted', '--color-text-secondary'],
];

const FOUNDRY_FONTS = [
  ['--vttf-font-body', '--font-body'],
  ['--vttf-font-mono', '--font-monospace'],
];

const EXTRA_TOKENS = [
  [
    '--vttf-glow-ember',
    '0 0 0 1px oklch(0.715 0.170 48 / 0.5), 0 0 24px -4px oklch(0.715 0.170 48 / 0.35)',
  ],
  ['--vttf-focus-ring', '0 0 0 2px oklch(0.715 0.170 48 / 0.45)'],
];

function cssVarName(path) {
  if (path[0] === 'color') return `--vttf-${path.slice(2).join('-')}`;
  if (path[0] === 'type' && path[1] === 'family') return `--vttf-font-${path[2]}`;
  if (path[0] === 'type' && path[1] === 'size') return `--vttf-text-size-${path[2]}`;
  if (path[0] === 'type' && path[1] === 'weight') return `--vttf-text-weight-${path[2]}`;
  if (path[0] === 'motion' && path[1] === 'duration') return `--vttf-duration-${path[2]}`;
  if (path[0] === 'motion' && path[1] === 'ease') return `--vttf-ease-${path[2]}`;
  return `--vttf-${path.join('-')}`;
}

function cssValue(raw, type) {
  if (type === 'fontFamily') {
    return raw.map((f) => (/\s/.test(f) ? `"${f}"` : f)).join(', ');
  }
  if (type === 'cubicBezier') {
    return `cubic-bezier(${raw.join(', ')})`;
  }
  if (type === 'shadow') {
    const layers = Array.isArray(raw) ? raw : [raw];
    return layers
      .map((s) => `${s.offsetX} ${s.offsetY} ${s.blur} ${s.spread} ${s.color}`)
      .join(', ');
  }
  return String(raw);
}

function tokenValue(t) {
  return t.$value ?? t.value;
}

function tokenType(t) {
  return t.$type ?? t.type;
}

StyleDictionary.registerFormat({
  name: 'css/vttforge-tokens',
  format: ({ dictionary }) => {
    const all = dictionary.allTokens;
    const isLight = (t) => t.path[0] === 'color' && t.path[1] === 'light-mode';
    const root = all.filter((t) => !isLight(t));
    const light = all.filter(isLight);

    const out = [];
    out.push('/*!');
    out.push(' * @vttforge/styles — tokens.css');
    out.push(' * Auto-generated from tokens.json. Do not edit by hand.');
    out.push(' *');
    out.push(' * Token strategy:');
    out.push(' *   :root                  — Forge default (dark, warm, ember accent)');
    out.push(' *   [data-theme="light"]   — Forge light overrides');
    out.push(' *   [data-theme="foundry"] — Follows the theme Foundry marks on the page');
    out.push(' */');
    out.push('');
    out.push('@layer vttforge.tokens {');

    out.push('  :root {');
    for (const t of root) {
      out.push(`    ${cssVarName(t.path)}: ${cssValue(tokenValue(t), tokenType(t))};`);
    }
    for (const [name, val] of EXTRA_TOKENS) {
      out.push(`    ${name}: ${val};`);
    }
    out.push('  }');
    out.push('');

    out.push('  [data-theme="light"] {');
    for (const t of light) {
      out.push(`    ${cssVarName(t.path)}: ${cssValue(tokenValue(t), tokenType(t))};`);
    }
    out.push('  }');
    out.push('');

    // Foundry marks its theme with .theme-light or .theme-dark on the body and
    // on each themed application. Each marker sets one private variable per
    // light token: the light value under .theme-light, the guaranteed-invalid
    // value under .theme-dark. A custom property inherits, so the nearest
    // marker above an element decides, and var() falls back to the dark value
    // when no marker sets it.
    const cssOf = (t) => cssValue(tokenValue(t), tokenType(t));
    const darkOf = new Map(root.map((t) => [cssVarName(t.path), cssOf(t)]));
    const foundryVar = (t) => `--vttf-foundry-${cssVarName(t.path).slice('--vttf-'.length)}`;
    const foundryText = new Map(FOUNDRY_TEXT);

    out.push('  .theme-light {');
    for (const t of light) out.push(`    ${foundryVar(t)}: ${cssOf(t)};`);
    out.push('  }');
    out.push('');

    out.push('  .theme-dark {');
    for (const t of light) out.push(`    ${foundryVar(t)}: initial;`);
    out.push('  }');
    out.push('');

    out.push('  [data-theme="foundry"] {');
    for (const t of light) {
      const name = cssVarName(t.path);
      const own = `var(${foundryVar(t)}, ${darkOf.get(name)})`;
      const foundryName = foundryText.get(name.slice('--vttf-'.length));
      out.push(`    ${name}: ${foundryName ? `var(${foundryName}, ${own})` : own};`);
    }
    for (const [name, foundryName] of FOUNDRY_FONTS) {
      out.push(`    ${name}: var(${foundryName}, ${darkOf.get(name)});`);
    }
    out.push('  }');

    out.push('}');
    out.push('');
    return out.join('\n');
  },
});

export default {
  source: ['tokens.json'],
  log: {
    warnings: 'disabled',
  },
  platforms: {
    css: {
      buildPath: 'dist/',
      files: [{ destination: 'tokens.css', format: 'css/vttforge-tokens' }],
    },
  },
};
