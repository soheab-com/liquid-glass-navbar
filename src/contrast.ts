export type BackdropTone = 'light' | 'dark';

/** What's behind the bar, from the app or from marked regions. Leave a field out to let regions decide it. */
export interface BackdropSignal {
  tone?: BackdropTone;
  /** Detailed content (photos, dense text) that benefits from more tint. */
  busy?: boolean;
}

export interface ContrastOptions {
  /** Icon edge and busy-backdrop halo. Defaults to true. */
  halo?: boolean;
  /** Label edge and busy-backdrop glow. Defaults to true. */
  glow?: boolean;
  /**
   * Content regions to watch: a selector or a function returning elements. Defaults to `[data-navbar-backdrop]`.
   * A region's `data-navbar-backdrop` lists its traits: `dark`, `light` and/or `busy`.
   */
  regions?: string | (() => Iterable<Element>);
  /** Add tint over busy regions and clear it again over quiet ones. Pass `busy` to choose the busy transparency (default 34). */
  adaptiveTint?: boolean | { busy?: number };
}

// The ancestors that clip a region (overflow other than visible), found once per region. A layout change that adds or
// removes clipping is rare; `forgetClipping()` clears the cache after a resize.
let clipCache = new WeakMap<Element, Element[]>();
export function forgetClipping(): void {
  clipCache = new WeakMap();
}
function clippersOf(region: Element): Element[] {
  let found = clipCache.get(region);
  if (found) return found;
  found = [];
  for (let parent = region.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    const style = getComputedStyle(parent);
    if (style.overflowX !== 'visible' || style.overflowY !== 'visible') found.push(parent);
  }
  clipCache.set(region, found);
  return found;
}

export function readBackdrop(nav: HTMLElement, regions: Iterable<Element>): Required<BackdropSignal> {
  const box = nav.getBoundingClientRect();
  const area = box.width * box.height;
  let dark = 0;
  let light = 0;
  let busy = false;
  if (!area) return { tone: 'light', busy: false };
  for (const region of regions) {
    // A region inside the bar can't be behind it.
    if (nav.contains(region)) continue;
    const traits = (region.getAttribute('data-navbar-backdrop') ?? '').split(/\s+/);
    const rect = region.getBoundingClientRect();
    let left = Math.max(rect.left, box.left),
      right = Math.min(rect.right, box.right),
      top = Math.max(rect.top, box.top),
      bottom = Math.min(rect.bottom, box.bottom);
    if (right <= left || bottom <= top) continue;
    // Only the part that shows counts: a region scrolled out of its own scrolling box is still laid out under the
    // bar, but nothing of it is visible there. Skip the bar's own ancestors, which clip the bar too.
    for (const clip of clippersOf(region)) {
      if (clip.contains(nav)) continue;
      const edge = clip.getBoundingClientRect();
      left = Math.max(left, edge.left);
      right = Math.min(right, edge.right);
      top = Math.max(top, edge.top);
      bottom = Math.min(bottom, edge.bottom);
      if (right <= left || bottom <= top) break;
    }
    if (right <= left || bottom <= top) continue;
    const share = ((right - left) * (bottom - top)) / area;
    if (traits.includes('dark')) dark += share;
    if (traits.includes('light')) light += share;
    if (traits.includes('busy') && share > 0.18) busy = true;
  }
  return { tone: dark >= 0.5 && dark > light ? 'dark' : 'light', busy };
}
