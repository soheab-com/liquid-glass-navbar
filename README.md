# Liquid Glass Navbar

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/branding/after-dark/banner-name.webp">
  <img src="docs/branding/field-notes/banner-name.webp" alt="Liquid Glass Navbar with the Map tab selected and a line refracting through the glass">
</picture>

A glass tab bar for the web, in the style of iOS. You write the buttons, it adds the glass, the sliding highlight and the swipe gesture. It's plain TypeScript and CSS, so it works with any framework or none.

**[Read the docs](https://soheab.com/navbar-builder/docs/)**: every option and method, with live examples you can change and the code that runs them.
**[Try the builder](https://soheab.com/navbar-builder/)**: design a bar, see it on a phone, tablet or desktop, and copy the code.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/mockups/showcase-dark.gif">
  <img src="docs/mockups/showcase.gif" alt="Tapping between tabs, then dragging the highlight across the bar: it swells into a bubble, highlights the nearest tab, stretches past the first tab and springs back">
</picture>

## Install

The package isn't on npm. Install a tagged version straight from GitHub:

```sh
npm install 'git+https://github.com/soheab-com/liquid-glass-navbar.git#v1.1.0'
```

It adds about 32 kB of JavaScript (minified and gzipped) and 10.5 kB of CSS (gzipped), with no dependencies. CI fails if either grows past its budget (`npm run size`).

The package ships compiled ES modules with TypeScript declarations, so the JavaScript works without a bundler. Importing it is safe during server rendering: it only touches the DOM when you mount a navbar. You still need to load the stylesheet, either through your bundler (`import '@soheab-com/liquid-glass-navbar/navbar.css'`) or with a `<link>`:

```html
<link rel="stylesheet" href="/node_modules/@soheab-com/liquid-glass-navbar/dist/navbar.css">
<script type="module">
  import { mountLiquidGlassNavbar } from '/node_modules/@soheab-com/liquid-glass-navbar/dist/index.js';
</script>
```

## Quick start

Write a normal `<nav>` with buttons. Mark the label and icon in each button, and mark the tab you start on with `aria-current="page"`.

```html
<nav id="tabs" aria-label="Main">
  <button type="button" aria-current="page">
    <svg data-navbar-icon viewBox="0 0 24 24" aria-hidden="true">...</svg>
    <span data-navbar-label>Home</span>
  </button>
  <button type="button">
    <svg data-navbar-icon viewBox="0 0 24 24" aria-hidden="true">...</svg>
    <span data-navbar-label>Schedule</span>
  </button>
  <button type="button">
    <svg data-navbar-icon viewBox="0 0 24 24" aria-hidden="true">...</svg>
    <span data-navbar-label>Map</span>
  </button>
</nav>
```

Then turn it into a navbar:

```ts
import { mountLiquidGlassNavbar } from '@soheab-com/liquid-glass-navbar';
import '@soheab-com/liquid-glass-navbar/navbar.css';

const navbar = mountLiquidGlassNavbar(document.querySelector('#tabs')!, {
  position: 'bottom',
  onSelect(button) {
    // Show the page that belongs to this tab.
  },
});
```

The navbar uses the platform UI font by default. Set `--lg-nav-font` on the navbar to use a different font stack.

Tapping or swiping to a tab moves `aria-current` to it and calls `onSelect`. Showing the right page is up to you.

If every tab is its own page, use links instead of buttons: `<a href="/schedule">`. Tapping a link, or ending a swipe on it, follows it like any other link.

## What it does

- A glass bar around your own buttons or links, on any edge or placed by your layout, with sections and actions.
- A highlight that follows your finger, with springs and a rubber band, and Dock-style magnify.
- Rows, a More menu or row of icons for what doesn't fit, and anchored popovers.
- Badges, compact while scrolling, context actions, and adaptive contrast over the page behind it.
- Keyboard, screen reader, Reduce Motion and Reduce Transparency support.

Everything is explained, with live examples, in the [docs](https://soheab.com/navbar-builder/docs/):
[quick start](https://soheab.com/navbar-builder/docs/#quick-start),
[options](https://soheab.com/navbar-builder/docs/#options),
[methods](https://soheab.com/navbar-builder/docs/#methods),
[TypeScript types](https://soheab.com/navbar-builder/docs/#types),
[HTML attributes](https://soheab.com/navbar-builder/docs/#attributes) and
[CSS variables](https://soheab.com/navbar-builder/docs/#css).

## Feature showcase

![Glass in motion. A diagonal line refracts through the glass, the lens follows a swipe, and an icon grows on hover.](docs/branding/after-dark/banner-features.webp)

![Navigation that adapts. A vertical rail separates Settings, a chevron folds away a filter row, and More reveals one row's hidden tabs.](docs/branding/field-notes/banner-features.webp)

![Actions where you need them. Counts and dots appear beside an open Create menu, a Back button accompanies temporary actions, and keyboard focus moves independently of selection in a right-to-left navbar.](docs/branding/sea-glass/banner-features.webp)

See each state at full size in the [mockup gallery](docs/mockups/README.md).

## Jump on hover

Use same-page links such as `<a href="#settings">Settings</a>` and opt in with `hoverNavigation: true`. A hover or drag previews the section without selecting the tab, changing the hash, or adding a history entry. Moving away restores the previous scroll position. Clicking or completing a swipe still follows the link normally.

```ts
mountLiquidGlassNavbar(nav, {
  hoverNavigation: { delay: 2000, keep: true },
});
```

`delay` defaults to zero in milliseconds. Set `keep: true` to leave the page at the previewed position, or `swipe: false` to preview only with a hovering pointer. Add `data-navbar-no-hover` to opt an item or section out. For button tabs or custom destinations, supply `onPreview(item)` and optionally `onPreviewEnd()` to manage your own preview. The built-in behavior only scrolls to IDs in the current document. Give two bars the same `group` value to preview and select across them in one swipe. Try it in the [hosted docs](https://soheab.com/navbar-builder/docs/#hover-navigation), or locally in [tests/hover-navigation.html](tests/hover-navigation.html) with `npm run demo` running.

## Swipe on an item

An item can answer a swipe that starts on it. Mark it with `data-navbar-item-swipe` and handle `onItemSwipe(item, direction)`. The navbar reports the direction and your app decides what it does. This Top/Bottom item jumps through a long page:

```html
<button type="button" data-navbar-action data-navbar-item-swipe aria-label="Go to the bottom">
  <svg data-navbar-icon viewBox="0 0 24 24" aria-hidden="true">...</svg>
  <span data-navbar-label>Bottom</span>
</button>
```

```ts
const jump = nav.querySelector<HTMLButtonElement>('[data-navbar-item-swipe]')!;
// The item shows Bottom near the top of the page and Top further down; keep its label and icon in step.
const edge = () => (scrollY < innerHeight / 2 ? 'bottom' : 'top');
const jumpTo = (to: 'top' | 'bottom') =>
  scrollTo({ top: to === 'top' ? 0 : document.documentElement.scrollHeight, behavior: 'smooth' });

mountLiquidGlassNavbar(nav, {
  position: 'bottom',
  // A tap, Enter or Space, or releasing the lens on the item: do what it shows.
  onAction(item) {
    if (item === jump) jumpTo(edge());
  },
  // A swipe up goes to the top, a swipe down to the bottom.
  onItemSwipe(item, direction) {
    if (item === jump) jumpTo(direction === 'up' ? 'top' : 'bottom');
  },
});
```

With no value, an item reports swipes across the bar: `'up'` and `'down'` in a top or bottom bar, `'left'` and `'right'` in a side bar, and sliding along the bar from it drags the lens as usual. To choose directions, list them: `data-navbar-item-swipe="up"`, or `"left right"` for sideways swipes in a bottom bar. Listing a direction along the bar turns sliding that way from this item into its swipe instead of a lens drag; the lens can still be dragged onto it from other items.

A swipe counts once it travels 30 pixels and at least one and a half times as far in its direction as sideways, so short, diagonal and cancelled movements report nothing. Tune this with `itemSwipe`:

```ts
mountLiquidGlassNavbar(nav, {
  // The defaults: any ordinary swipe counts, however slow, with no waiting first.
  itemSwipe: { distance: 30, ratio: 1.5, duration: 0, delay: 0 },
});
```

`distance` is in pixels, `ratio` is how many times further in the swipe's direction than sideways, `duration` is the longest the swipe may take from its first movement to release (0, the default, means no limit; set it to accept only quick flicks), and `delay` is how long the finger must rest on the item before moving, in milliseconds. A swipe that starts moving before the delay reports nothing. The click that would follow a swipe is swallowed, so the item fires once.

To guide the finger while it moves, `onItemSwipeProgress(item, progress)` reports `{ direction, distance, progress, ready }` on each move, where `progress` runs from 0 to 1 toward the needed distance and `ready` means letting go now would call `onItemSwipe`. It ends with `null`. Or set `itemSwipe: { indicator: true }` for a built-in arrow that points from the item in the swipe's direction, grows with it, and turns solid once the swipe would count.

A marked item uses `touch-action: none`, so a touch that starts on it can't scroll the page. The rest of the bar scrolls the page as usual. [Try it in the docs](https://soheab.com/navbar-builder/docs/#item-swipe).

### Double tap

Tapping an item twice in quick succession scrolls the page back to the top, the way tapping the current tab does on iOS. The first tap still selects the item.

`doubleTap.action` sets what a double tap does on every item: `'top'` (the default), `'none'`, or a function that gets the item and a `scrollToTop` function:

```ts
mountLiquidGlassNavbar(nav, {
  doubleTap: {
    action(item, scrollToTop) {
      refresh(item.dataset.navbarKey);
      scrollToTop();
    },
    // The defaults. Point `scroller` at your scrolling element if the page doesn't scroll the window.
    interval: 350,
    scroller: window,
  },
});
```

An item can override that with `data-navbar-double-tap`: `"top"` and `"none"` work as above, and any other value calls `onItemDoubleTap`, where you read the value from the item:

```html
<button data-navbar-item data-navbar-double-tap="search">…</button>
<button data-navbar-item data-navbar-double-tap="none">…</button>
```

```ts
mountLiquidGlassNavbar(nav, {
  onItemDoubleTap(item) {
    if (item.dataset.navbarDoubleTap === 'search') openSearch();
  },
});
```

Pass `doubleTap: false` to turn it off everywhere. More, the collapse chevron, menu items and the keyboard don't count as taps here.

## Multi-row navigation

Open the [catalog demo](examples/catalog.html) after starting the demo server. The bar has a filter row, an equal-width preset row and a main row. Try the chevron, the theme and accent controls, switching catalogs, and resizing across 900 px.

Use `layout: 'rows'` and put `data-navbar-row="1"`, `data-navbar-row="2"`, and so on on sections or on direct items. Sections are direct children marked with `data-navbar-section`.

```html
<nav id="catalog" aria-label="Catalog">
  <div data-navbar-section data-navbar-row="1" data-navbar-max-visible="0:2 900:none">
    <!-- Filter items -->
  </div>
  <div data-navbar-section data-navbar-row="2" data-navbar-equal>
    <!-- Equal-width preset items -->
  </div>
  <div data-navbar-section data-navbar-row="3">
    <!-- Main tabs and actions -->
  </div>
</nav>
```

```ts
const navbar = mountLiquidGlassNavbar(document.querySelector('#catalog')!, {
  position: 'bottom',
  layout: 'rows',
  collapsible: {
    rows: [1, 2],
    initial: localStorage.getItem('catalog-collapsed') === 'true' ? 'collapsed' : 'open',
    hideLabel: 'Hide',
    showLabel: 'Show',
  },
  onCollapse(collapsed) {
    localStorage.setItem('catalog-collapsed', String(collapsed));
  },
  onResize({ height }) {
    document.body.style.setProperty('--navigation-space', `${height}px`);
  },
  overflow: { moreLabel: false, maxVisible: { 0: 4, 900: 12 } },
  lens: { style: 'tinted' },
  colors: { selected: 'color-mix(in srgb, var(--accent) 78%, var(--text))' },
  contrast: { halo: false, glow: false },
  scrollCompact: { threshold: 24 },
  animations: true,
});
```

- **Collapse state.** `collapsible: true` collapses the numbered rows above the last numbered row. Pass `rows` to choose which rows collapse. `initial` defaults to `'open'`. The default `toggle: 'auto'` adds an accessible chevron in the final row and keeps it out of More. Pass an interactive `HTMLElement` for a custom control with its own accessible name, or `false` to drive collapse yourself. Set `anchor` to an element or selector to animate toward a separate control. Read `navbar.collapsed` for the target state and call `navbar.setCollapsed(value)` to change it. `onCollapse` fires when the target changes, including programmatic changes. Use `spring: { response, dampingRatio }` to tune the motion. Reduce Motion applies the target immediately. During a swipe, moving the lens onto the chevron previews the opposite state. Swipe away to restore the rows, or release on the chevron to commit the change. Releasing on a newly revealed tab selects it and keeps its row open. Collapse and scroll compact have independent state. Items already in More from a collapsed row remain available through More while that row is hidden. `onCollapse` fires when the target changes. `onCollapseEnd(collapsed)` fires once the committed state reaches its final layout, so it is the place for follow-up layout work such as `setOverflow()`. Layout changes made during a collapse are applied when it settles, and the remaining row stays in place. The chevron exposes only its current label, and its accessible name and `aria-expanded` change together. Pressing the chevron moves the lens onto it briefly. If the selected tab is in a collapsing row, the lens moves to the remaining-row item marked `data-navbar-collapsed-current`, or to the chevron if no item is marked, and returns when the row opens.
- **First layout.** The lens uses the selected item’s layout coordinates as numbered rows settle, including while items glide. Mount the bar normally and call `sync()` for application-driven markup changes.
- **Resize.** `onResize({ width, height })` reports the navbar’s border-box size on initial layout and when it changes, including during a collapse spring. For a bottom-fixed bar or a bar inside a bottom-anchored container, the bottom row stays vertically anchored.
- **Items and sections.** `navbar.setItemHidden(item, true)` removes an item from layout and More, while retaining its DOM node and selection. Pass `false` to show it. Neighbours spring to their new positions. Add `data-navbar-equal` to a section for equal widths within that section. Equal widths are capped at the space available, and labels that don’t fit are truncated with an ellipsis.
- **Overflow.** `moreLabel: false` hides the visual More label while preserving its accessible name. `maxVisible` accepts a number, a map of minimum viewport widths to limits, or a function of viewport width. With overflow enabled, `data-navbar-max-visible` caps a section: a number such as `"2"`, or breakpoints such as `"0:2 900:none"` (minimum viewport width, then a limit or `none`). Section caps and `maxVisible` count only movable items. Items marked `data-navbar-overflow="never"`, More, and the automatic collapse toggle never count. Swipe the lens onto More to preview its menu. Swipe away to close the preview, or release on More to leave it open. A tap, click, or keyboard activation also moves the lens onto More while its menu is open. When the menu closes, the lens returns to the selected tab, or moves to the item chosen from the menu. In a collapsible bar the limit is planned for the expanded rows, so collapsing a row never hands its slots to the remaining rows.
- **Scroll for more.** Use `overflow: 'scroll'` on a single row or side bar to keep every item in the bar. Scroll along the bar to reach the rest. Keyboard focus also brings items into view. The scroll gesture takes the place of dragging the lens.
- **Per-row overflow.** In `layout: 'rows'`, `overflow: { perRow: true }` gives each numbered row its own More and its own limit. Use `rowLimits` to override `maxVisible` per row, for example `rowLimits: { 1: 4, 3: { 0: 0, 900: 4 } }`. Call `navbar.openOverflow({ row })` to open a specific row’s menu. Opening one row’s menu closes the others. This lets a filter strip be a collapsible row of the same bar, so it collapses with the bar and is included in `onResize`.
- **Lens appearance.** Use `lens: { style: 'glass' | 'tinted' | 'outline', accent }` at mount or call `navbar.setLens(options)` to change it live. By default the lens uses a softened version of the selected icon color, with a translucent fill and a clearer rim. A lens accent overrides that color independently. Pass a CSS color expression, or set `--lg-nav-lens-accent` in your stylesheet. Use `background` or `radius` to customize the fill or shape. Set `blur` in pixels for the drag backdrop, and use `pressScale` and `dragScale` for zoom. Each scale accepts a number or an `[x, y]` pair. While it moves fast, the lens stretches along its path and narrows across it, then springs back to round; `stretch` sets how far, as a share of its size (0.12 by default, 0 to keep it round). Reduce Motion disables lens zoom and stretch, and Reduce Transparency disables lens backdrop blur. `setLens()` restores the stylesheet defaults.
- **Colors and contrast.** `setColors()` accepts CSS color expressions in the navbar’s style scope, including `var()` and `color-mix()`. Resting colors follow the cascade automatically. If the theme changes during a gesture or lens glide, call `refreshColors()` to rebuild the active color overlays. `contrast: { halo: false, glow: false }` disables the icon and label effects independently. Both default to enabled. Use `refractionSources: false` for native blur in Safari when a page has a lot of moving content.
- **Content updates.** Call `navbar.update(replacementNav, { key, animate })` with a detached or parsed nav containing the new items and sections. The mounted nav and its attributes stay in place. New items are moved from detached replacement markup, preserving their listeners. Use a stable `data-navbar-key`, an ID, or a custom `key(element)` function to retain nodes when their link or label changes. Numbered sections fall back to their row number, links to their literal `href`, and unkeyed nodes to matching markup. Supply unique keys for repeated destinations or multiple sections in the same row. Use `aria-current="page"` in the replacement to choose the next tab. The lens glides to it, new items rise in, and removed items fade out. Pass `animate: false` for an immediate update. Application-level selection callbacks still fire only on activation. The update options also accept `layout`, `maxRows`, and `collapsible`, so a page that needs an extra row or different collapsible rows can glide to it without remounting. Visibility set with `setItemHidden()` carries over to the matching keyed item unless the replacement overrides it: `hidden` hides the item and `data-navbar-hidden="false"` shows it.
- **Current item.** When more than one item has `aria-current="page"`, mounting, `sync()`, and `update()` all choose the item in the highest-numbered row, then the first in markup order. Set `warnOnMultipleCurrent: true` in development builds to log a warning when this happens.
- **View Transitions.** Pass `viewTransitionName: 'site-navigation'` to give the bar a unique `view-transition-name`. The navbar injects styles that show only the live new snapshot, without fading or additive blending. Its own springs keep running while `document.startViewTransition()` cross-fades the rest of the page. The name and styles are removed in `destroy()`.

## React and Vue

Optional bindings mount the bar on a `<nav>` you render and destroy it on unmount. They add about 1 kB each, and React and Vue stay your own dependencies.

```tsx
import { useRef } from 'react';
import { useLiquidGlassNavbar } from '@soheab-com/liquid-glass-navbar/react';
import '@soheab-com/liquid-glass-navbar/navbar.css';

function Tabs({ onOpen }: { onOpen: (tab: string) => void }) {
  const ref = useRef<HTMLElement>(null);
  const navbar = useLiquidGlassNavbar(ref, {
    position: 'bottom',
    onSelect: (item) => onOpen(item.dataset.tab!),
  });
  return (
    <nav ref={ref} aria-label="Main">
      <button type="button" data-tab="home" aria-current="page"><span data-navbar-label>Home</span></button>
      <button type="button" data-tab="search"><span data-navbar-label>Search</span></button>
    </nav>
  );
}
```

```ts
// Vue: in <script setup>, with <nav ref="nav"> in the template.
import { ref } from 'vue';
import { useLiquidGlassNavbar } from '@soheab-com/liquid-glass-navbar/vue';

const nav = ref<HTMLElement>();
const navbar = useLiquidGlassNavbar(nav, () => ({ position: 'bottom', onSelect: (item) => open(item) }));
```

Options are read when the bar mounts. Callbacks always call the latest version, so they can use current props and state. To change anything else later, call methods on the returned instance (`navbar.setColors(…)`, `navbar.update(…)`); it is `null` (React) or `undefined` (Vue) until the bar has mounted. Let the navbar own the selection: re-rendering the `<nav>`'s children from React or Vue state would fight it, so use `navbar.select()` or `navbar.update()` to change them.

## How the glass looks

- **Bending.** In Chromium the glass bends the live page behind it. Its rim is modelled as a rounded slab of glass (index 1.5) whose edge follows a squircle: light looking down through the rim bends by Snell's law, so content near the edge is drawn in and squeezed, a narrow band at the very edge shows it mirrored, and the flat middle stays clear. Blue bends a little more than red, so the rim shows a faint colour fringe; where the glass is flat the colours line up again. What shows through is diffused a little, and more over busy content, so text behind the bar doesn't compete with the labels, while colours pass through. Safari and Firefox bend a copy of the elements you mark (see [Browser support](#browser-support)).
- **Light.** Each piece of glass has a lit rim: a sharp highlight on the edge facing the light, a fainter one opposite where the light leaves the glass, a sheen on the lit side and a little shade on the far side. Set `--lg-nav-light-angle` (a CSS angle; `0deg`, the default, is light from the top and `-35deg` from the upper left) to move the light, `--lg-nav-highlight` for its colour and `--lg-nav-depth` for the shade. The rim sits above the tint, so it stays bright however much tint the glass has.
- **Reflections.** The rim also picks up light from what lies around the glass, up to about 50px past its edge: under a blue photo the top edge glows blue, and a round button lights up on the side that faces it. Chromium mirrors the live surroundings. Safari and Firefox sample the colours there a few times a second (images from your own site, or served with CORS headers, backgrounds and gradients). `glass: { reflection: 0 }` turns it off.
- **Styles.** `glass: { style }` picks `'regular'` (iOS's default), `'clear'` or `'tinted'`, like the Liquid Glass slider in iOS 27. In dark mode their tint and blur are matched to a screen recording of that slider; the light versions are their counterparts by eye.
- **Edge and shadow.** A dark hairline around the glass separates it from the page, also on plain white; `--lg-nav-edge` sets its colour. A tight contact shadow and a soft ambient one lift the bar a little. Over busy content (text or images behind the glass, or a `busy` backdrop) a third shadow adds separation. `--lg-nav-shadow` sets its colour.
- **The lens.** At rest the selected item sits on a neutral pill, a little darker than the glass, and only the icon and label take the accent colour. Set `lens: { accent }` to tint the pill and give it a ring. While you drag it, it swells into a clear bubble with a faint coloured rim and stretches with its speed.
- **Dark mode.** A page that supports dark mode (`color-scheme: dark`, or `light dark` with a dark system setting) gets graphite glass, a dimmer rim, deeper shadows and a lighter accent. Each colour still yields to its `--lg-nav-*` variable. Pages without a `color-scheme` keep the light glass. With `contrast` turned on, the glass also turns smoky over regions marked dark, whatever the page's scheme.
- **Accessibility settings.** Increase Contrast drops the light play on the rim along with the other changes below, and forced colours drop it entirely.

### Adjust the glass

```ts
const navbar = mountLiquidGlassNavbar(nav, {
  glass: { style: 'clear', bend: 1.4, reflection: 0.8 },
});
navbar.setGlass({ style: 'tinted', lightAngle: -35 }); // options you leave out go back to their defaults
```

| Option | Range | Default | What it does |
| --- | --- | --- | --- |
| `style` | `'clear'`, `'regular'`, `'tinted'` | `'regular'` | The tint and blur together. An explicit `transparency` sets the tint instead. |
| `blur` | 0 to 60 px | per style | How much the glass blurs what's behind it. Safari and Firefox keep a bent copy sharp and ignore it there. |
| `bend` | 0 to 2 | 1 | How strongly the rim bends the backdrop. |
| `dispersion` | 0 to 4 | 1 | The colour fringe along the rim. Chromium only. |
| `reflection` | 0 to 1 | 1 | Light from around the glass in its rim. |
| `gloss` | 0 to 1 | 1 | How bright the lit rim is. |
| `lightAngle` | degrees | 0 | Where the rim's light comes from. |

### Labels

On Apple devices the labels use San Francisco, the system font. Its licence doesn't allow using it as a web font, so elsewhere the bar uses [Inter](https://rsms.me/inter/), its closest open relative, if your page loads it or the device has it, and then the system font. Set `--lg-nav-font` for another font, and `--lg-nav-label-size`, `--lg-nav-label-weight` and `--lg-nav-label-tracking` for its size (`.66rem`), weight (`500`) and letter spacing (`.01em`). Text and icons have no outline; only glass you can see straight through (`style: 'clear'`, or a `transparency` of 60 or more) gives them a soft glow to stay readable.

## Keyboard, right-to-left and accessibility settings

- **Keyboard.** Tab reaches every item; Enter or Space activates it. The arrow keys move focus between the bar's items, More and the collapse chevron in screen order, Up and Down move between rows (or along a vertical bar), and Home and End jump to the first and last. Inside an open More menu, Up and Down move between its items and Escape closes it, returning focus to More. Arrow keys only move focus; they never select. Pass `keyboardNavigation: false` to turn them off. Focused items get a ring in the accent colour; set `--lg-nav-focus` to change it.
- **Reordering.** With `reorderable: true`, Alt+Arrow moves the focused item and a polite live region announces its new position ("Moved Home to position 2 of 5"). Pass `reorderAnnouncement(item, position, count)` to translate it.
- **Right-to-left.** In a `dir="rtl"` page or nav, tabs run right to left, a swipe selects the tab under the finger, the rubber band stretches past either visual end, More sits at the visual end, and arrow keys and Alt+Arrow follow the screen.
- **Reduce Motion** swaps springs for immediate changes. Springs also settle straight away when the page is hidden. **Reduce Transparency** turns off blur and refraction.
- **Increase Contrast** (`prefers-contrast: more`) makes the surface nearly opaque, draws a solid rim and a thicker lens ring, uses full-strength labels, and underlines the current tab's label.
- **Forced colours** (Windows High Contrast and similar) draws the bar with system colours: a `CanvasText` outline, a `Highlight` lens and `HighlightText` for the selected item.

## Performance

The glass only works when something changes. What's behind the bar is sampled about seven times a second while the page scrolls, and not at all for a bar that is off screen. A resizing bar stretches the bend it has and draws an exact one once it settles.

`quality` sets how much work the glass may do, read when the bar mounts:

| Value | Effect |
| --- | --- |
| `'auto'` (default) | `reduced` on devices that report 2 GB of memory or less, otherwise `full`. Only Chromium reports memory. |
| `'full'` | Everything described above. |
| `'reduced'` | One bending pass instead of three (no colour fringe), no reflections, no blur inside the dragged lens, and fewer samples while scrolling. |

For a page with many bars, or one aimed at older phones, pass `quality: 'reduced'`.

## Browser support

| Browser | Minimum | Glass |
| --- | --- | --- |
| Chrome, Edge and other Chromium browsers | 111 | Bends the live backdrop |
| Safari (macOS and iOS) | 16.2 | Bends a copy of the elements marked `data-navbar-refract`; frosted otherwise |
| Firefox | 121 | Bends a copy of the elements marked `data-navbar-refract`; frosted otherwise |

Every engine gets the same layout, lens, gestures and overflow. Only how the glass bends what's behind it differs: Safari and Firefox can't apply SVG filters to a backdrop, so they bend a copy of the backdrop elements you mark. Without marked elements they show frosted glass with blur, saturation and a rim highlight. Reduce Transparency turns the bending off everywhere. The end-to-end tests run in Chromium, Firefox and WebKit.

## Code map

- [Local API index](docs/api.md) — integration, public types, and instance methods. The hosted docs also have a [plain-text index](https://soheab.com/navbar-builder/docs/llms.txt).
- [src/index.ts](src/index.ts) — package entry point. It only re-exports.
- [src/navbar.ts](src/navbar.ts) — the mounted navbar: selection, swipe gestures, layout, overflow, collapse, keyed updates, and `destroy()`.
- [src/types.ts](src/types.ts) — public option, method, and item types.
- [src/dom.ts](src/dom.ts), [src/limits.ts](src/limits.ts), [src/update.ts](src/update.ts), [src/view-transition.ts](src/view-transition.ts), and [src/lifecycle.ts](src/lifecycle.ts) — markup helpers, visible-item limits, keyed-update matching, View Transition support, and the cleanup helper `destroy()` runs.
- [src/keyboard.ts](src/keyboard.ts), [src/badges.ts](src/badges.ts), [src/backdrop-tint.ts](src/backdrop-tint.ts), and [src/context-actions.ts](src/context-actions.ts) — arrow keys and reordering, badges, transparency and adaptive contrast, and context actions.
- [src/react.ts](src/react.ts) and [src/vue.ts](src/vue.ts) — the optional framework bindings.
- [src/navbar.css](src/navbar.css) — layout, glass styling, custom properties, and accessibility media queries.
- [src/popover.ts](src/popover.ts) — shared anchored popovers, including the surface used by the More menu.
- [src/spring.ts](src/spring.ts) — spring motion and rubber-band math.
- [src/compact.ts](src/compact.ts), [src/contrast.ts](src/contrast.ts), [src/refraction.ts](src/refraction.ts), and [src/rim.ts](src/rim.ts) — scroll direction, backdrop tone detection, glass refraction, and the lit rim on each piece of glass.
- [examples/demo.ts](examples/demo.ts) and [examples/index.html](examples/index.html) — interactive demo with controls. [examples/features.ts](examples/features.ts) and [examples/features.html](examples/features.html) — focused scenarios for layout, overflow, and other options.

## Run the demo and tests

```sh
npm ci
npm run demo
```

`npm run demo` serves the [demo](examples/index.html), the [feature examples](examples/features.html), and the [multi-row catalog](examples/catalog.html) at `http://127.0.0.1:4173/examples/`.

```sh
npm run check      # strict TypeScript
npm test           # unit tests (Vitest)
npm run test:e2e   # end-to-end tests in Chromium, Firefox and WebKit (Playwright)
```

Run `npx playwright install` once to download the browsers.

## The builder and docs

[site/](site) holds everything on [soheab.com/navbar-builder](https://soheab.com/navbar-builder/): the builder, the docs and the changelog page. It's built from the navbar in this repository, so the two can't drift apart.

```sh
npm run build:site   # builds the navbar, then site/dist
```

- `site/dist/` is a static site. Building there puts it live where a server points at that folder; `OUT=some/dir node site/build.mjs` builds somewhere else first. Serve `index.html` files without caching and `assets/` (named by content) with long caching.
- The docs' options, methods and types come from the navbar's own types. `{{api …}}` in [site/src/docs/index.html](site/src/docs/index.html) says which belong to a section; any that no section names are listed at the end by themselves. The changelog page is this repository's [CHANGELOG.md](CHANGELOG.md).
- Custom CSS in the builder can arrive through a shared link, so it's untrusted. The browser parses it, only style rules are kept, rules with `url()`, `@import` or escapes are dropped, and the rest is scoped to the navbar. Serve the builder with a Content Security Policy that blocks other origins too.

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for what changed in each version.

## License

[Mozilla Public License 2.0](LICENSE). You can use the navbar in any project, open or closed. If you change its own files and ship them, you share those changes under the same license; your app's code stays yours.

## Disclaimer

This project isn't made by, affiliated with or endorsed by Apple. Apple and iOS are trademarks of Apple Inc. Liquid Glass is Apple's name for its design style; this is an independent take on the look.
