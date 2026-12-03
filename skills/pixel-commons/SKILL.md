---
name: pixel-commons
description: Build or adapt web interfaces with Pixel Commons v0.1 when the user requests this design system, its pixel components, character motion, or data visualizations. Covers static HTML and bundler-based applications.
---

# Pixel Commons

Start with the task a visitor completes. Pick a reading order, decide which value or action comes first, then assemble the screen with the package. Use the same surfaces and controls when switching between a brand experience and a dense workspace.

## Find the implementation

Locate an installed `@pixel-commons/ui`, a vendored `lib/`, or the source repository’s `pixel-commons/`. The [documentation site](https://eunsujeo.github.io/pixel-design-lab-preview/pixel-commons/) has live examples. The [v0.1.0 archive](https://eunsujeo.github.io/pixel-design-lab-preview/pixel-commons/downloads/pixel-commons-ui-0.1.0.tgz) contains fonts, sprites, tokens, controls and ES modules. Use the existing app's toolchain. A static project can copy `package/lib/` to `vendor/pixel-commons/` after extracting the archive.

## Compose the screen

- Set `data-theme="light|dark"` on the document element. Set `data-pixel="quiet|expressive"` and `data-accent="teal|amber|blue"` on the document or a nested scope. Use semantic ink, surface and status tokens. Use `--pc-on-accent` on accent fills and `--pc-accent-ink` for accent text on a neutral surface.
- Use quiet for portfolio tables, financial totals, monitoring and persistent controls. Try expressive on a community cover, empty collection or welcome panel. Scenery and the mascot are optional. Do not turn token changes into per-service copies of control CSS.
- Use `--pc-heading` for role-aware headings, `--pc-font` for paragraphs and form controls, and tabular figures for comparing values. Check Korean, Latin and digits in the same line. Keep original typography and illustration licenses with the package.
- Start with a native labeled control and the matching library class. Use Tabs for switching views in place, Dropdown for transient actions, Dialog for details that require focus, and Toast for brief feedback. Tables retain captions, headers and enough width to read values. Call `enhance(root)` on the screen and dispose it when unmounting. Consult the [component examples](https://eunsujeo.github.io/pixel-design-lab-preview/pixel-commons/#components) for exact markup.
- Use `icon(name)` for shared 8-cell symbols. Place the accessible name on an icon-only button. Keep repeated decorative icons hidden from assistive technology.
- Use `chart(host, options)` and its `update(partial)` for changing data. Distinguish a measured zero from `null` (missing). Specify units and labels, preserve sign and decimal precision, and keep the final value readable during transitions. Donuts show parts of a nonnegative whole; use a signed bar or line for gains and losses. Test a missing period and a rapid second update. [Chart examples](https://eunsujeo.github.io/pixel-design-lab-preview/pixel-commons/#charts)
- The approved sprite is CHAR-03R with CHAR-04.3 motion. Use `character(canvas,{state:'working',size:32,autoplay:true})`. Use the provided slate, gaze, blink and footwear. Preserve frame durations and integer display scaling. Use `player.setClip('success', {autoplay:true})` on completion and `player.setEnabled(false)` to switch off an existing player. Set `enabled:false` to start hidden, provide a text status, and destroy the player on unmount. Respect reduced motion and use the optional outline on a dark surface. [Character examples](https://eunsujeo.github.io/pixel-design-lab-preview/pixel-commons/#characters)

## Static implementation example

```html
<link rel="stylesheet" href="./vendor/pixel-commons/pixel-commons.css">
<main data-accent="blue" data-pixel="quiet">
  <h1>수집량</h1>
  <div id="series"></div>
  <button type="button" class="pc-button" data-variant="primary">다음 기간</button>
</main>
<script type="module">
  import { enhance, chart } from './vendor/pixel-commons/index.js';
  const root = document.querySelector('main');
  const dispose = enhance(root);
  const plot = chart(root.querySelector('#series'), {
    type: 'bar', title: '수집량', labels: ['월','화','수'],
    values: [7, null, 0], unit: '건'
  });
  root.querySelector('button').onclick = () => plot.update({values:[8, 0, 12]});
  // For an SPA unmount, call plot.destroy() and dispose().
</script>
```

Before handing over, operate the screen by keyboard and at a narrow width. Check focus, error recovery, empty data, dark mode and reduced motion. Keep the mood of an illustration in the illustration; do not add scenic backgrounds behind tables or reproduce reference graphics.
