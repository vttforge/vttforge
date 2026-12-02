# Binding to Foundry's Theme V2

Foundry v13 and v14 set CSS custom properties that follow the user's light or
dark choice. Use them and your package changes with the rest of the interface.

```css
@layer my-package {
  .my-window {
    color: var(--color-text-primary, #efe6d8);
    border: 1px solid var(--color-border, #302831);
    font-family: var(--font-body, system-ui, sans-serif);
  }
}
```

These are the variables that carry a value on an application:

| Category | Variables |
|---|---|
| Text | `--color-text-primary`, `--color-text-secondary`, `--color-text-emphatic`, `--color-text-subtle` |
| Border | `--color-border` (the same value in light and dark) |
| Accents | `--color-warm-1`, `--color-warm-2`, `--color-warm-3`, `--color-cool-3` |
| Fonts | `--font-body`, `--font-sans`, `--font-serif`, `--font-monospace` |

Foundry has no background variable you can use as a colour. `--background` is a
translucent dark colour in the dark theme and a parchment image in the light
theme. Other names you may have seen, such as `--color-bg-primary`,
`--color-bg-secondary`, `--color-bg-option`, `--color-border-light-primary`,
`--color-text-hyperlink` and `--font-primary`, are empty on an ApplicationV2
window in v14. A declaration that reads one falls back or becomes invalid.

## Follow the theme with `@vttforge/styles`

Set `data-theme="foundry"` on the sheet root, or on any element inside it.

```html
<div class="my-system sheet" data-theme="foundry">...</div>
```

Text, muted text, the body font and the mono font come from Foundry's
variables. Every other `--vttf-*` token, such as surfaces, borders, accents and
the signal colours, comes from the Forge light palette under Foundry's light
theme and from the Forge dark palette otherwise.

Foundry marks its theme with `theme-light` or `theme-dark` on the body and on
each themed application. The nearest mark above the element wins, so a dark
application inside a light body renders dark. A mark below the element with the
attribute changes nothing, so do not set the attribute on `body`. With no mark, as on a preview
page, the result is Forge dark.

## Use a cascade layer

Foundry uses `@layer`. Wrap your CSS in a named layer. A game system can then
override you without writing `!important`, and your rules do not outrank
Foundry's own by specificity.

`@vttforge/styles` publishes under `vttforge.*`. Pick your own package id as
the layer name, never `system`, which Foundry owns.

## Give every variable a fallback

```css
color: var(--color-text-primary, #f0f0e0);
```

Your CSS may load where Foundry's variables are not defined: a preview page, a
screenshot tool, a test harness. A missing custom property makes the
declaration invalid rather than falling back to inherited.
