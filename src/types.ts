// Public types, plus the internal shapes shared across the navbar implementation.

import type { ScrollCompactOptions } from './compact.js';
import type { BackdropSignal, ContrastOptions } from './contrast.js';
import type { NavbarHoverOptions } from './hover.js';
import type { AnchoredPopover, AnchoredPopoverOptions } from './popover.js';
import type { RefractionSources } from './refraction.js';
import type { SpringOptions } from './spring.js';

export type NavbarPosition = 'top' | 'bottom' | 'left' | 'right';

/** What equal widths do when the widest item doesn't fit the bar. */
export type EqualWidthOverflow = 'natural' | 'truncate' | 'grow';

/**
 * `row` keeps one row (the default). `wrap` wraps items into rows inside one glass surface. `rows` gives each row
 * its own centered glass pill. Multi-row layouts apply to top and bottom bars; side bars always use one column.
 */
export type NavbarLayout = 'row' | 'wrap' | 'rows';

/** `menu` lists the extra items in an anchored menu; `expand` opens a row of glass icons above More. */
export type NavbarOverflowStyle = 'menu' | 'expand' | 'scroll';

/** For the `expand` style: one shared glass pill, or a glass circle per icon. */
export type NavbarOverflowSurface = 'shared' | 'individual';

/** How the More button looks: an icon with a label, or a vertical ⋮ icon only. */
export type NavbarOverflowTrigger = 'more' | 'dots';

/** The colour of a status badge. */
export type NavbarBadgeStatus = 'info' | 'success' | 'warning' | 'error';

/** Where context actions go: instead of the navigation, before or after it, or in place of one section or item. */
export type NavbarContextPlacement = 'replace' | 'start' | 'end' | HTMLElement;

/** The Back item of context actions. */
export interface NavbarBackItem {
  label?: string;
  icon?: Element;
}

/** A look of their own for context actions' pills. */
export interface NavbarContextLook {
  colors?: NavbarColors;
  background?: string;
  transparency?: number;
}

export type NavbarVisibleLimit = number | Readonly<Record<number, number>> | ((viewportWidth: number) => number);

export interface NavbarCollapseOptions {
  /** Row numbers to collapse. Defaults to every row before the last. */
  rows?: readonly number[];
  initial?: 'open' | 'collapsed';
  /** Defaults to an automatically generated button. */
  toggle?: 'auto' | HTMLElement | false;
  /** Element or selector within the navbar to animate toward. Defaults to the collapse toggle. */
  anchor?: HTMLElement | string;
  hideLabel?: string;
  showLabel?: string;
  spring?: Pick<SpringOptions, 'response' | 'dampingRatio'>;
}

export interface NavbarSize {
  readonly width: number;
  readonly height: number;
}

export interface NavbarUpdateOptions {
  /** Stable identity for items and sections. Return undefined to use the default keys. */
  key?: (element: HTMLElement) => string | undefined;
  /** Defaults to true. */
  animate?: boolean;
  layout?: NavbarLayout;
  /** Set to null to restore the default limit. */
  maxRows?: number | null;
  /** Changes which rows collapse without remounting the navbar. */
  collapsible?: boolean | NavbarCollapseOptions;
}

export interface NavbarOverflowOptions {
  /** Scroll a single row or side bar to reveal items beyond the available space. */
  style?: NavbarOverflowStyle;
  /** For `expand`: one shared glass pill (default) or a glass circle per icon. */
  surface?: NavbarOverflowSurface;
  /** `more` (default) shows an icon with a label; `dots` shows only a vertical ⋮ icon, keeping the label for screen readers. */
  trigger?: NavbarOverflowTrigger;
  /** The More button's label. Default "More". */
  label?: string;
  /** An icon for the More button, cloned into it. Defaults to an ellipsis. */
  icon?: Element;
  /** Show at most this many items in the bar, not counting More. */
  maxVisible?: NavbarVisibleLimit;
  moreLabel?: boolean;
  /** In rows layout, give each authored row its own More and visible-item budget. */
  perRow?: boolean;
  /** Overrides maxVisible for individual authored rows when perRow is enabled. */
  rowLimits?: Readonly<Record<number, NavbarVisibleLimit>>;
  /** Keep the popover inside this element. Defaults to the viewport. */
  boundary?: HTMLElement;
  /** Close More when the page scrolls. Default false: it stays open, and only a tap outside closes it. */
  closeOnScroll?: boolean;
}

export type NavbarBadge =
  | { count: number; max?: number; label?: string }
  | { dot: true; label?: string }
  | { status: NavbarBadgeStatus; label: string };

export interface ItemVisibility {
  icon?: boolean;
  label?: boolean;
}

/**
 * Tab colours. `selected` is what the lens lights up (the current tab, and anything you drag over); `unselected`
 * is every other tab. The icon and label versions override those for just that part. Any CSS colour works.
 */
export interface NavbarColors {
  selected?: string;
  unselected?: string;
  selectedIcon?: string;
  selectedLabel?: string;
  unselectedIcon?: string;
  unselectedLabel?: string;
}

export type NavbarLensStyle = 'glass' | 'tinted' | 'outline';
/** Uniform scale or separate horizontal and vertical scales. */
export type NavbarLensScale = number | readonly [horizontal: number, vertical: number];

export interface NavbarLensOptions {
  /** Defaults to the original glass lens. */
  style?: NavbarLensStyle;
  /** CSS color expression for the lens fill and rim. Defaults to a softer version of the selected icon color. */
  accent?: string;
  /** Override the fill with a CSS background. */
  background?: string;
  /** CSS border radius. Defaults to a pill. */
  radius?: string;
  /** Backdrop blur during a drag, in pixels. Defaults to 1.5. */
  blur?: number;
  /** Zoom while pressed. Defaults to [1.08, 1.05]. */
  pressScale?: NavbarLensScale;
  /** Zoom while dragging. Defaults to [1.22, 1.38]. */
  dragScale?: NavbarLensScale;
  /**
   * How far the lens stretches along its path when it moves fast, as a share of its size (it narrows across by half
   * as much). Defaults to 0.12; 0 keeps it round. Reduce Motion turns it off.
   */
  stretch?: number;
}

/** How the glass itself looks. Leave anything out to keep the stylesheet's default. */
export interface NavbarGlassOptions {
  /**
   * `regular` (the default) blurs a little and lets colours through, like iOS at its default setting. `clear` shows
   * the page almost sharp, and `tinted` blurs it to a wash of colour under a stronger tint, like the two ends of the
   * Liquid Glass slider in iOS 27. An explicit `transparency` sets the tint instead.
   */
  style?: 'clear' | 'regular' | 'tinted';
  /** How much the glass blurs what's behind it, in px. The styles use about 0.6, 2 and 10. */
  blur?: number;
  /**
   * Blur the bent rim as much as the middle, so the glass is one even piece. Chromium does so anyway; Safari and Firefox
   * show a sharp rim otherwise. Default false.
   */
  frostedRim?: boolean;
  /** How strongly the rim bends the backdrop, as a share of the usual bend: 0 is flat, 1 the default, up to 2. */
  bend?: number;
  /** How much the rim splits colours, as a share of the usual amount: 0 is none, 1 the default, up to 4. Chromium only. */
  dispersion?: number;
  /** How much light from around the glass shows in its rim, from 0 to 1 (the default). */
  reflection?: number;
  /** How bright the lit rim is, from 0 to 1 (the default). */
  gloss?: number;
  /** Where the rim's light comes from, in degrees: 0 (the default) is from the top, -35 from the upper left. */
  lightAngle?: number;
}

/** The direction of a swipe that starts on an item marked `data-navbar-item-swipe`. */
export type NavbarSwipeDirection = 'up' | 'down' | 'left' | 'right';

/** When a swipe on an item marked `data-navbar-item-swipe` counts. The defaults suit a quick, ordinary flick. */
export interface NavbarItemSwipeOptions {
  /** How far the finger must travel across the bar, in px. Default 30. */
  distance?: number;
  /** How many times further across the bar than along it, so diagonals don't count. Default 1.5. */
  ratio?: number;
  /** The longest the swipe may take, from when it starts moving to release, in ms. Default 0: no limit. Set it to only accept quick flicks. */
  duration?: number;
  /** How long the finger must rest on the item before it starts moving, in ms. Default 0: no wait. */
  delay?: number;
  /**
   * Draw an arrow from the item in the swipe's direction while the finger moves. It grows with the swipe and lights
   * up once letting go would count. Default false.
   */
  indicator?: boolean;
}

/** A swipe on an item that is under way: where it is heading and whether letting go now would report it. */
export interface NavbarItemSwipeProgress {
  direction: NavbarSwipeDirection;
  /** Pixels travelled across the bar. */
  distance: number;
  /** `distance` as a share of the distance a swipe needs, from 0 to 1. */
  progress: number;
  /** Whether releasing now calls `onItemSwipe`: far enough, clear enough, in time, and a direction the item lists. */
  ready: boolean;
}

/** What a double tap on an item does. */
export interface NavbarDoubleTapOptions {
  /** The longest gap between the two taps, in ms. Default 350. */
  interval?: number;
  /** What scrolls to the top. Defaults to the window. Pass a function to resolve it at tap time. */
  scroller?: Window | HTMLElement | (() => Window | HTMLElement | null | undefined);
  /**
   * What a double tap does on every item without its own `data-navbar-double-tap`: `'top'` (the default) scrolls to
   * the top, `'none'` does nothing, or a function runs your own action for any item.
   */
  action?: 'top' | 'none' | ((item: NavbarItem, scrollToTop: () => void) => void);
}

export interface LiquidGlassNavbarOptions {
  onSelect?: (button: NavbarItem) => void;
  autoSelect?: boolean;
  onAction?: (button: NavbarItem) => void;
  /**
   * Called when a swipe that starts on an item marked `data-navbar-item-swipe` counts. With no value, the item
   * reports swipes across the bar: up or down in a top or bottom bar, left or right in a side bar. Listing directions
   * (`"up"`, `"left right"`, …) reports just those; a direction along the bar replaces lens dragging from that item.
   * The navbar only reports the direction; what it does is up to you.
   * The click that would follow the swipe is swallowed, so a tap and a swipe never both fire.
   */
  onItemSwipe?: (item: NavbarItem, direction: NavbarSwipeDirection) => void;
  /**
   * Called as a swipe on an item marked `data-navbar-item-swipe` moves, so you can show where it's heading, and with
   * `null` when the finger lifts or the swipe is cancelled (after `onItemSwipe`, if it counted).
   */
  onItemSwipeProgress?: (item: NavbarItem, progress: NavbarItemSwipeProgress | null) => void;
  /** Tune when an item swipe counts: distance, direction ratio, longest duration and a resting delay. */
  itemSwipe?: NavbarItemSwipeOptions;
  /**
   * The double-tap action for items marked `data-navbar-double-tap` with a value other than `top` or `none`, such
   * as `data-navbar-double-tap="search"`. Read the value from the item. `scrollToTop` runs the default.
   */
  onItemDoubleTap?: (item: NavbarItem, scrollToTop: () => void) => void;
  /** Turn the double tap off with `false`, or set its timing, scroller and the action for every item. On by default. */
  doubleTap?: boolean | NavbarDoubleTapOptions;
  onReorder?: (order: readonly NavbarItem[], section: HTMLElement) => void;
  enabled?: () => boolean;
  position?: NavbarPosition;
  labels?: boolean;
  equalWidth?: boolean;
  equalWidthOverflow?: EqualWidthOverflow;
  background?: string;
  transparency?: number;
  /**
   * Safari can't bend what's behind an element, so there the glass bends a copy of these elements instead (a CSS
   * selector or a function). Defaults to `[data-navbar-refract]`; mark the page's backdrop, such as a fixed wallpaper.
   * With the default, elements that scroll only take part with `data-navbar-refract="scroll"`, because their copy
   * follows scrolling from script and can trail a little on iOS; elements you pass yourself are always taken.
   * Pass false to use native blur instead of copied refraction in Safari. Chromium bends the live page and ignores this.
   */
  refractionSources?: RefractionSources | false;
  /**
   * Safari only: how much of the glass shows that copy. `all` (the default) suits a fixed backdrop. `rim` bends a copy at
   * the edge of the glass and leaves the middle to the browser's own blur of the live page, for content that scrolls.
   */
  refractionArea?: 'all' | 'rim';
  /** Safari only: makes the copy of one of the `refractionSources`, when a plain clone is too heavy or needs its parents' styles. */
  refractionCopy?: (source: Element) => HTMLElement;
  /**
   * How much work the glass may do, read when the bar mounts. `reduced` bends the backdrop in one pass instead of
   * three (no colour fringe at the rim), leaves out the reflections and the blur inside a dragged lens, and checks what's behind the bar
   * less often while scrolling. `auto`, the default, reduces it on devices that report 2 GB of memory or less.
   */
  quality?: 'auto' | 'full' | 'reduced';
  colors?: NavbarColors;
  lens?: NavbarLensOptions;
  /** The glass itself: its style, blur, bend, colour fringe, reflections and light. Change it later with `setGlass`. */
  glass?: NavbarGlassOptions;
  /** Preview same-page destinations while hovering or swiping. Off by default. */
  hoverNavigation?: boolean | NavbarHoverOptions;
  reorderable?: boolean;
  /** Multi-row layout. Assign items or sections to rows with `data-navbar-row="2"`. */
  layout?: NavbarLayout;
  /** With `overflow`, the most rows to use before items move into More. Defaults to 1 for `row`, unlimited otherwise. */
  maxRows?: number;
  /** Move items that don't fit into a More button. `true` uses a menu. Keep an item in the bar with `data-navbar-overflow="never"`. */
  overflow?: boolean | NavbarOverflowStyle | NavbarOverflowOptions;
  /** Called when items move between the bar and More. */
  onOverflowChange?: (overflowed: readonly NavbarItem[]) => void;
  /** Start compact: icons only. */
  compact?: boolean;
  /** Compact the bar while scrolling down and restore labels when scrolling up. */
  scrollCompact?: boolean | ScrollCompactOptions;
  collapsible?: boolean | NavbarCollapseOptions;
  onCollapse?: (collapsed: boolean) => void;
  /** Fires when the committed collapse or expand reaches its final layout. */
  onCollapseEnd?: (collapsed: boolean) => void;
  /** Unique snapshot name. The navbar stays live during a same-document View Transition. */
  viewTransitionName?: string;
  /** Log a warning for multiple current items. Enable this in development builds. */
  warnOnMultipleCurrent?: boolean;
  /**
   * Arrow keys move focus between the bar's items, More and the collapse chevron, in screen order (rows with
   * Up and Down); Home and End jump to the first and last. Inside an open More menu, Up and Down move between its
   * items. Enter or Space still activates. Defaults to true.
   */
  keyboardNavigation?: boolean;
  /** Text announced to screen readers after Alt+Arrow moves an item. Defaults to English. */
  reorderAnnouncement?: (item: NavbarItem, position: number, count: number) => string;
  /** Reports changes to the navbar's border box, including spring frames. */
  onResize?: (size: NavbarSize) => void;
  onCompactChange?: (compact: boolean) => void;
  /** Adapt the foreground and tint to what's behind the bar. `true` watches `[data-navbar-backdrop]` regions. */
  contrast?: boolean | ContrastOptions;
  /** Dock-style magnification: icons near the pointer or finger grow and rise, then settle as it moves on. */
  magnify?: boolean | NavbarMagnifyOptions;
  /** Extra motion, off by default: `true` turns on all of it, or pick with `{ reflow, popovers, tap, badges }`. */
  animations?: boolean | NavbarAnimations;
}

/** Opt-in motion. Everything is a spring that can be interrupted, and none of it runs with Reduce Motion. */
export interface NavbarAnimations {
  /** Items glide to their new place when they move between the bar and More, change rows, or the bar resizes. */
  reflow?: boolean;
  /** More and anchored popovers open and close on a spring from their trigger. */
  popovers?: boolean;
  /** A small squish while a tab is pressed, and a bounce of its icon when it becomes selected. */
  tap?: boolean;
  /** Badges pop in, pulse when their count changes, and shrink away when removed. */
  badges?: boolean;
}

export interface NavbarMagnifyOptions {
  /** How large the icon under the pointer grows. Default 1.4. */
  scale?: number;
  /** How far it rises away from the bar's edge, in px. Default 10. */
  lift?: number;
  /** How far from the pointer neighbours still react, in px. Default 110. */
  range?: number;
}

export interface ContextActionsOptions {
  /** A temporary accessible name for the bar, such as "Actions for 2 files". */
  label?: string;
  /**
   * Where the actions go. `replace` (the default) swaps out the whole navigation. `start` and `end` add them
   * beside it. A section or item of the bar replaces just that part.
   */
  placement?: NavbarContextPlacement;
  /** Add a Back item that returns to the previous items. Pass `{ label, icon }` to change it. */
  back?: boolean | NavbarBackItem;
  /** Called when the Back item is used, after the previous items are back. */
  onBack?: () => void;
  /** Class names for the actions' pills, for your own styles. */
  className?: string;
  /** A look of their own: colours, a background and transparency for the actions' pills. */
  look?: NavbarContextLook;
}

export interface LiquidGlassNavbar {
  sync(): void;
  setPosition(position?: NavbarPosition): void;
  setLabels(visible: boolean): void;
  setEqualWidth(equal: boolean, overflow?: EqualWidthOverflow): void;
  setBackground(background?: string): void;
  setTransparency(percentage?: number): void;
  /**
   * Safari only: copy the `refractionSources` again after their content changed. With `keep`, sources that were copied
   * before keep their copy, so this is cheap enough for a list that adds and drops items while it scrolls.
   */
  refreshRefraction(options?: { keep?: boolean }): void;
  setColors(colors?: NavbarColors): void;
  refreshColors(): void;
  /** Change the lens appearance. Omit options to use the stylesheet defaults. */
  setLens(options?: NavbarLensOptions): void;
  /** Change the glass. Options you leave out go back to their defaults. */
  setGlass(options?: NavbarGlassOptions): void;
  setCollapsed(collapsed: boolean): void;
  readonly collapsed: boolean;
  setItemHidden(item: NavbarItem, hidden: boolean): void;
  /** Reconcile direct items and sections from replacement markup, keeping the mounted nav. */
  update(replacement: HTMLElement, options?: NavbarUpdateOptions): void;
  setItemVisibility(item: NavbarItem, visibility: ItemVisibility): void;
  setReorderMode(active: boolean): void;
  reorder(order: readonly NavbarItem[]): void;
  /** Mark an item as the current tab without calling `onSelect`, for example to restore a saved tab. */
  select(item: NavbarItem): void;
  setLayout(layout: NavbarLayout, maxRows?: number): void;
  setOverflow(overflow?: LiquidGlassNavbarOptions['overflow']): void;
  /** Items currently behind More, in order. */
  readonly overflowItems: readonly NavbarItem[];
  openOverflow(options?: { focus?: boolean; row?: number }): void;
  closeOverflow(): void;
  /** Show a count, dot or status on an item. Pass `null` to remove it. */
  setBadge(item: NavbarItem, badge: NavbarBadge | null): void;
  setCompact(compact: boolean): void;
  setScrollCompact(options?: boolean | ScrollCompactOptions): void;
  readonly compact: boolean;
  setContrast(options?: boolean | ContrastOptions): void;
  /** Tell the bar what's behind it. Overrides region detection for the fields you pass; call with nothing to clear. */
  setBackdrop(signal?: BackdropSignal): void;
  /** Temporarily replace the navigation with your own items or `[data-navbar-section]` groups. */
  showContextActions(nodes: readonly HTMLElement[], options?: ContextActionsOptions): void;
  /** Leave context mode, restoring the navigation and the tab that was selected before. */
  hideContextActions(): void;
  readonly contextActive: boolean;
  setMagnify(options?: boolean | NavbarMagnifyOptions): void;
  setAnimations(options?: boolean | NavbarAnimations): void;
  /** An anchored popover for one of the bar's items. Activating the item, by tap or swipe, toggles it. */
  createPopover(
    trigger: NavbarItem,
    content: Node | readonly Node[],
    options?: AnchoredPopoverOptions,
  ): AnchoredPopover;
  destroy(): void;
}

/** @internal */
export interface More {
  button: HTMLButtonElement;
  dot: HTMLElement;
  host: HTMLElement;
  popover: AnchoredPopover;
}

/** @internal */
export interface Gesture {
  id: number;
  start: number;
  crossStart: number;
  origin: { x: number; y: number };
  free: boolean;
  dragging: boolean;
  draggedItem: NavbarItem | null;
  openedOverflow?: More;
  collapseBeforePreview?: boolean;
  /** Whether the gesture can drag the lens. False for an item with only an item swipe. */
  lens: boolean;
  /** An item swipe this gesture may become; `active` once movement across the bar has claimed it. */
  swipe?: {
    item: NavbarItem;
    directions: readonly NavbarSwipeDirection[];
    active: boolean;
    /** When the finger pressed, and when movement across the bar claimed the swipe (performance.now()). */
    pressedAt: number;
    movedAt?: number;
    /** The axis the swipe was claimed on. */
    axis?: 'x' | 'y';
  };
}

/** @internal */
export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}
/** @internal */
export interface Unit {
  element: HTMLElement;
  width: number;
  row: number | undefined;
  equalItemWidth?: number;
}

/** A tab or action: a `<button>`, or an `<a href>` for sites where each tab is its own page. */
export type NavbarItem = HTMLButtonElement | HTMLAnchorElement;
