import { mountLiquidGlassNavbar, type LiquidGlassNavbar, type LiquidGlassNavbarOptions } from '@soheab-com/liquid-glass-navbar';
import '@soheab-com/liquid-glass-navbar/navbar.css';
import { icons, type IconName } from '../icons.js';
import lakeFile from '../images/lake.jpg';
import meadowFile from '../images/meadow.jpg';
import './docs.css';
import { color, escape } from './highlight.mjs';
import { themeButton } from './theme.js';

declare const HAS_GLASS: boolean;

// Examples: what's in the bar, its options, and the controls that change them. The code shown is printed from the same
// options the bar is mounted with. --------------------------------------------------------------------------------------

type Value = string | number | boolean;
type State = Record<string, Value>;
type Item = [label: string, icon: IconName, attributes?: Record<string, string>];
type Knob = [key: string, label: string, kind: 'check' | 'color' | readonly (readonly [value: string, label: string])[] | { min: number; max: number; unit?: string }];
interface Live {
  nav: HTMLElement;
  bar: LiquidGlassNavbar;
  box: HTMLElement;
  /** The scrolling page behind the bar, in examples that have one. */
  page: HTMLElement;
  state: State;
  say(text: string): void;
}
interface Example {
  state: State;
  knobs: Knob[];
  height: number;
  /** What's behind the bar: a photo, or a page to scroll. */
  behind: 'photo' | 'page' | 'files';
  items(state: State): Item[][];
  options(state: State): Record<string, unknown>;
  /** Show the markup too, for examples that are about it. */
  markup?: boolean;
  /** Code after mounting, as text and for real. */
  code?(state: State): string;
  run?(live: Live): (() => void) | void;
  hint?: string;
}

const current = { 'aria-current': 'page' };
const search: Item = ['Search', 'search', { 'data-navbar-action': '', 'aria-label': 'Search', 'data-navbar-hide-label': '' }];
const tabs: Item[] = [['Home', 'home', current], ['Schedule', 'calendar'], ['Map', 'map'], ['Saved', 'heart']];
const many: Item[] = [...tabs, ['Chats', 'chat'], ['Alerts', 'bell'], ['Music', 'music'], ['Photos', 'camera'], ['Shop', 'cart'], ['Profile', 'person']];
/** Leaves out what's at its default, so the code only shows what matters. */
const unless = (value: Value | undefined, usual: Value, result: unknown = value): unknown => (value === usual ? undefined : result);
const positions = [['bottom', 'Bottom'], ['top', 'Top'], ['left', 'Left'], ['right', 'Right']] as const;

const examples: Record<string, Example> = {
  play: {
    height: 380, behind: 'page',
    state: { position: 'bottom', labels: true, scrollCompact: true, magnify: false },
    knobs: [['position', 'Position', positions], ['labels', 'Labels', 'check'], ['scrollCompact', 'Compact on scroll', 'check'], ['magnify', 'Magnify', 'check']],
    items: () => [tabs, [search]],
    options: ({ position, labels, scrollCompact, magnify }) => ({ position, labels: unless(labels!, true), scrollCompact: unless(scrollCompact!, false), magnify: unless(magnify!, false) }),
    hint: 'Tap a tab, drag across the bar, or scroll the page behind it.',
  },
  sections: {
    height: 170, behind: 'photo', markup: true,
    state: { sections: true, action: true, labels: true, equalWidth: false },
    knobs: [['sections', 'Two sections', 'check'], ['action', 'Search action', 'check'], ['labels', 'Labels', 'check'], ['equalWidth', 'Equal width', 'check']],
    items: ({ sections, action }) => {
      const main = tabs.slice(0, 3);
      return !action ? [main] : sections ? [main, [search]] : [[...main, search]];
    },
    options: ({ labels, equalWidth }) => ({ position: 'bottom', labels: unless(labels!, true), equalWidth: unless(equalWidth!, false) }),
  },
  look: {
    height: 230, behind: 'photo',
    state: { ...(HAS_GLASS ? { style: 'regular' } : {}), transparency: -1, selected: '#2152a5', lens: 'glass' },
    knobs: [
      ...(HAS_GLASS ? [['style', 'Glass', [['clear', 'Clear'], ['regular', 'Regular'], ['tinted', 'Tinted']]] satisfies Knob] : []),
      ['transparency', 'Transparency', { min: -1, max: 100, unit: '%' }],
      ['selected', 'Selected', 'color'],
      ['lens', 'Highlight', [['glass', 'Glass'], ['tinted', 'Tinted'], ['outline', 'Outline']]],
    ],
    items: () => [tabs, [search]],
    options: ({ style, transparency, selected, lens }) => ({
      position: 'bottom',
      glass: style === undefined ? undefined : unless(style, 'regular', { style }),
      transparency: unless(transparency!, -1),
      colors: unless(selected!, '#2152a5', { selected }),
      lens: unless(lens!, 'glass', { style: lens }),
    }),
  },
  swiping: {
    height: 200, behind: 'photo',
    state: { magnify: true, animations: true },
    knobs: [['magnify', 'Magnify icons', 'check'], ['animations', 'Extra bounce', 'check']],
    items: () => [many.slice(0, 5)],
    options: ({ magnify, animations }) => ({ position: 'bottom', magnify: unless(magnify!, false), animations: unless(animations!, false) }),
    hint: 'Press a tab and slide.',
  },
  itemSwipe: {
    height: 320, behind: 'page', markup: true,
    state: { indicator: true },
    knobs: [['indicator', 'Show an arrow', 'check']],
    items: () => [tabs.slice(0, 3), [['Jump', 'arrow-down', { 'data-navbar-action': '', 'data-navbar-item-swipe': '' }]]],
    options: ({ indicator }) => ({
      position: 'bottom',
      itemSwipe: unless(indicator!, false, { indicator }),
      onItemSwipe: raw("(item, direction) => jump(direction === 'up' ? 'top' : 'bottom')"),
      onAction: raw("() => jump('bottom')"),
    }),
    run: ({ page, say }) => {
      const jump = (to: 'top' | 'bottom'): void => {
        page.scrollTo({ top: to === 'top' ? 0 : page.scrollHeight, behavior: 'smooth' });
        say(`To the ${to}.`);
      };
      callbacks.onItemSwipe = (_, direction) => jump(direction === 'up' ? 'top' : 'bottom');
      callbacks.onAction = () => jump('bottom');
    },
    hint: 'Swipe up or down on Jump.',
  },
  reordering: {
    height: 170, behind: 'photo',
    state: { editing: true },
    knobs: [['editing', 'Reorder mode', 'check']],
    items: () => [tabs],
    options: () => ({ position: 'bottom', reorderable: true, onReorder: raw('(items) => save(items)') }),
    code: ({ editing }) => `navbar.setReorderMode(${editing});`,
    run: ({ bar, state, say }) => {
      bar.setReorderMode(state.editing === true);
      callbacks.onReorder = (items) => say(items.map((item) => item.textContent?.trim()).join(', '));
    },
    hint: 'Drag a tab to another place.',
  },
  fit: {
    height: 300, behind: 'photo',
    state: { width: 100, count: 8, layout: 'row', overflow: 'menu', collapsible: false },
    knobs: [
      ['width', 'Width', { min: 45, max: 100, unit: '%' }], ['count', 'Items', { min: 3, max: 10 }],
      ['layout', 'Layout', [['row', 'One row'], ['wrap', 'Wrap'], ['rows', 'Pill per row']]],
      ['overflow', 'More', [['menu', 'Menu'], ['expand', 'Icons'], ['scroll', 'Scroll'], ['off', 'Off']]],
    ],
    items: ({ count }) => [many.slice(0, Number(count))],
    options: ({ layout, overflow }) => ({
      position: 'bottom',
      layout: unless(layout!, 'row'),
      overflow: unless(overflow!, 'off', overflow === 'menu' ? true : overflow),
      maxRows: layout === 'row' || overflow === 'off' || overflow === 'scroll' ? undefined : 2,
    }),
  },
  popovers: {
    height: 290, behind: 'photo',
    state: { count: 3, status: 'none' },
    knobs: [['count', 'Unread', { min: 0, max: 120 }], ['status', 'Sync', [['none', 'None'], ['success', 'Good'], ['warning', 'Warning'], ['error', 'Error']]]],
    items: () => [[['Home', 'home', current], ['Chats', 'chat'], ['Sync', 'gear']], [['Create', 'plus', { 'data-navbar-action': '' }]]],
    options: () => ({ position: 'bottom', animations: true }),
    code: ({ count, status }) => [
      count ? `navbar.setBadge(chats, { count: ${count}, label: '${count} unread' });` : 'navbar.setBadge(chats, null);',
      ...(status === 'none' ? [] : [`navbar.setBadge(sync, { status: '${status}', label: 'Sync: ${status}' });`]),
      'navbar.createPopover(create, [newNote, newList]);',
    ].join('\n'),
    run: ({ nav, bar, box, state, say }) => {
      const [, chats, sync, create] = nav.querySelectorAll('button');
      const count = Number(state.count);
      if (count) bar.setBadge(chats!, { count, label: `${count} unread` });
      if (state.status !== 'none') bar.setBadge(sync!, { status: state.status as 'success', label: `Sync: ${state.status}` });
      const choices = ['New note', 'New list'].map((label) => {
        const button = Object.assign(document.createElement('button'), { type: 'button', className: 'choice', textContent: label });
        button.addEventListener('click', () => say(`${label}.`));
        return button;
      });
      bar.createPopover(create!, choices, { label: 'Create', boundary: box });
    },
  },
  scrolling: {
    height: 340, behind: 'page',
    state: { compact: true, contrast: true },
    knobs: [['compact', 'Compact', 'check'], ['contrast', 'Adapt to the page', 'check']],
    items: () => [tabs],
    options: ({ compact, contrast }) => ({
      position: 'bottom',
      scrollCompact: unless(compact!, false),
      contrast: unless(contrast!, false, { adaptiveTint: true }),
    }),
    hint: 'Scroll down and back up.',
  },
  actions: {
    height: 320, behind: 'files',
    state: { placement: 'replace', back: true },
    knobs: [['placement', 'Place', [['replace', 'Instead'], ['start', 'Before'], ['end', 'After']]], ['back', 'Back button', 'check']],
    items: () => [[['Home', 'home'], ['Files', 'calendar', current], ['Shared', 'person']]],
    options: () => ({ position: 'bottom' }),
    code: ({ placement, back }) => {
      const options = print({ placement: unless(placement!, 'replace'), back: unless(back!, false), onBack: back ? raw('() => clearSelection()') : undefined });
      return `// When files are selected:\nnavbar.showContextActions([share, move]${options === '{}' ? '' : `, ${options}`});\n// And when they no longer are:\nnavbar.hideContextActions();`;
    },
    run: ({ bar, page, state, say }) => {
      const files = [...page.querySelectorAll('button')];
      const clear = (): void => files.forEach((file) => file.setAttribute('aria-pressed', 'false'));
      const show = (): void => {
        const chosen = files.filter((file) => file.getAttribute('aria-pressed') === 'true').length;
        if (!chosen) return bar.hideContextActions();
        const actions = [['Share', 'arrow-up'], ['Favourite', 'heart']] as const;
        bar.showContextActions([...template(actions.map(([label, icon]) => itemHtml([label, icon, { 'data-navbar-action': '' }])).join('')).children] as HTMLElement[], {
          placement: state.placement as 'replace', back: state.back === true, onBack: clear, label: `Actions for ${chosen} files`,
        });
      };
      for (const file of files) file.addEventListener('click', () => {
        file.setAttribute('aria-pressed', String(file.getAttribute('aria-pressed') !== 'true'));
        show();
      });
      callbacks.onAction = (item) => say(`${item.textContent?.trim()}.`);
    },
    hint: 'Select a file.',
  },
};

// Printing code ---------------------------------------------------------------------------------------------------------

interface Raw { raw: string }
const raw = (text: string): Raw => ({ raw: text });
const isRaw = (value: unknown): value is Raw => typeof value === 'object' && value !== null && 'raw' in value;
function print(value: unknown, indent = ''): string {
  if (typeof value === 'string') return `'${value}'`;
  if (isRaw(value)) return value.raw;
  if (typeof value !== 'object' || value === null) return String(value);
  const entries = Object.entries(value).filter(([, entry]) => entry !== undefined);
  if (!entries.length) return '{}';
  const line = `{ ${entries.map(([key, entry]) => `${key}: ${print(entry)}`).join(', ')} }`;
  if (line.length < 44) return line;
  return `{\n${entries.map(([key, entry]) => `${indent}  ${key}: ${print(entry, `${indent}  `)},\n`).join('')}${indent}}`;
}
const attributesOf = (attributes: Record<string, string> = {}): string =>
  Object.entries(attributes).map(([name, value]) => (value === '' ? ` ${name}` : ` ${name}="${escape(value)}"`)).join('');
const itemHtml = ([label, icon, attributes]: Item): string =>
  `<button type="button"${attributesOf(attributes)}><svg data-navbar-icon viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[icon]}"/></svg><span data-navbar-label>${label}</span></button>`;
const navHtml = (groups: Item[][]): string =>
  `<nav aria-label="Example">${groups.map((group) => (groups.length > 1 ? `<div data-navbar-section>${group.map(itemHtml).join('')}</div>` : group.map(itemHtml).join(''))).join('')}</nav>`;
/** The markup as someone would read it: icons and labels shortened. */
function navCode(groups: Item[][]): string {
  const line = ([label, , attributes]: Item): string => `<button${attributesOf(attributes)}>${label}…</button>`;
  const body = groups.length > 1
    ? groups.map((group) => `  <div data-navbar-section>\n${group.map((item) => `    ${line(item)}`).join('\n')}\n  </div>`)
    : groups[0]!.map((item) => `  ${line(item)}`);
  return `<nav>\n${body.join('\n')}\n</nav>`;
}
const template = (html: string): DocumentFragment => {
  const holder = document.createElement('template');
  holder.innerHTML = html;
  return holder.content;
};

// Running them ----------------------------------------------------------------------------------------------------------

const story = `<img src="{lake}" alt="" data-navbar-backdrop="dark busy" loading="lazy"><h3>Where the water meets the mountains</h3><p>At first light the lake mirrors the peaks. Follow the shoreline past the cabins and watch the colours change.</p>
  <div class="night" data-navbar-backdrop="dark"><h3>After sunset</h3><p>The last ferry leaves the harbour as the lights come on.</p></div>
  <img src="{meadow}" alt="" data-navbar-backdrop="busy" loading="lazy"><h3>Across the meadow</h3><p>Morning mist hangs above the field. Take the trail along the trees for a view of the valley.</p><p>Stay on the ridge as the path curves back toward the lake.</p>`;
const files = ['Brief.pdf', 'Notes.md', 'Draft.png'].map((name) => `<button type="button" aria-pressed="false">${name}</button>`).join('');

type Callbacks = Pick<LiquidGlassNavbarOptions, 'onItemSwipe' | 'onAction' | 'onReorder'>;
/** Filled by the example that is being mounted. */
let callbacks: Callbacks = {};

function setUp(figure: HTMLElement, example: Example): { start(): void; stop(): void } {
  const state = { ...example.state };
  const box = document.createElement('div');
  box.className = `box box--${example.behind}`;
  box.style.height = `${example.height}px`;
  const panel = document.createElement('div');
  panel.className = 'knobs';
  const said = Object.assign(document.createElement('p'), { className: 'said', textContent: example.hint ?? '' });
  said.setAttribute('role', 'status');
  const code = document.createElement('div');
  code.className = 'code';
  code.innerHTML = '<pre tabindex="0"><code></code></pre><button type="button" class="copy">Copy</button>';
  figure.append(box, said, panel);
  figure.after(code);

  let bar: LiquidGlassNavbar | undefined;
  let frame = 0;
  function writeCode(): void {
    const groups = example.items(state);
    const more = example.code?.(state);
    const script = `${more ? 'const navbar = ' : ''}mountLiquidGlassNavbar(nav, ${print(example.options(state))});${more ? `\n\n${more}` : ''}`;
    code.querySelector('code')!.innerHTML = `${example.markup ? `${color(navCode(groups), 'html')}\n\n` : ''}${color(script, 'ts')}`;
  }
  function stop(): void {
    cancelAnimationFrame(frame);
    frame = 0;
    bar?.destroy();
    bar = undefined;
    box.replaceChildren();
  }
  function start(): void {
    const scrolled = box.querySelector('.page')?.scrollTop ?? 0;
    stop();
    const page = document.createElement('div');
    page.className = `page page--${example.behind}`;
    page.innerHTML = example.behind === 'page' ? story.replace('{lake}', lake).replace('{meadow}', meadow) : example.behind === 'files' ? files : '';
    if (example.behind === 'page') page.tabIndex = 0;
    box.style.width = state.width === undefined ? '' : `${state.width}%`;
    box.append(page, template(navHtml(example.items(state))));
    page.scrollTop = scrolled;
    const nav = box.querySelector('nav')!;
    const own: Callbacks = {};
    const options = Object.fromEntries(Object.entries(example.options(state)).filter(([, value]) => value !== undefined && !isRaw(value)));
    if (options.scrollCompact) options.scrollCompact = { source: page };
    if (options.overflow === true) options.overflow = { style: 'menu', boundary: box };
    bar = mountLiquidGlassNavbar(nav, {
      ...(options as LiquidGlassNavbarOptions),
      doubleTap: { scroller: page },
      onItemSwipe: (...all) => own.onItemSwipe?.(...all),
      onAction: (item) => own.onAction?.(item),
      onReorder: (...all) => own.onReorder?.(...all),
    });
    callbacks = own;
    example.run?.({ nav, bar, box, page, state, say: (text) => { said.textContent = text; } });
    callbacks = {};
  }
  const change = (key: string, value: Value): void => {
    state[key] = value;
    // The width only moves the box: the bar adapts by itself, which is what the example shows.
    if (key === 'width') box.style.width = `${value}%`;
    else if (!frame) frame = requestAnimationFrame(() => { writeCode(); start(); });
  };
  panel.append(...example.knobs.map((knob) => control(knob, state, change)));
  if (!example.knobs.length) panel.remove();
  writeCode();
  return { start, stop };
}

function control([key, label, kind]: Knob, state: State, change: (key: string, value: Value) => void): HTMLElement {
  if (Array.isArray(kind)) {
    const group = document.createElement('div');
    group.className = 'knob';
    group.innerHTML = `<span>${label}</span><span class="seg" role="group" aria-label="${label}">${kind.map(([value, text]) => `<button type="button" value="${value}" aria-pressed="${value === state[key]}">${text}</button>`).join('')}</span>`;
    group.addEventListener('click', (event) => {
      const pressed = (event.target as Element).closest('button');
      if (!pressed) return;
      for (const button of group.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button === pressed));
      change(key, pressed.value);
    });
    return group;
  }
  const wrapper = document.createElement('label');
  wrapper.className = 'knob';
  const input = document.createElement('input');
  const name = Object.assign(document.createElement('span'), { textContent: label });
  if (kind === 'check') {
    input.type = 'checkbox';
    input.checked = state[key] === true;
    input.addEventListener('change', () => change(key, input.checked));
    wrapper.append(input, name);
  } else if (kind === 'color') {
    input.type = 'color';
    input.value = String(state[key]);
    input.addEventListener('input', () => change(key, input.value));
    wrapper.append(name, input);
  } else {
    const { min, max, unit = '' } = kind as { min: number; max: number; unit?: string };
    const output = document.createElement('output');
    // Below zero stands for leaving the option out.
    const show = (): void => { output.value = Number(input.value) < 0 ? 'Auto' : `${input.value}${unit}`; };
    Object.assign(input, { type: 'range', min: String(min), max: String(max), value: String(state[key]) });
    input.addEventListener('input', () => { show(); change(key, input.valueAsNumber); });
    show();
    wrapper.append(name, input, output);
  }
  return wrapper;
}

const lake = new URL(lakeFile, import.meta.url).href;
const meadow = new URL(meadowFile, import.meta.url).href;

// Only examples near the screen have a bar, so a long page never holds more than a few.
const running = new Map<Element, ReturnType<typeof setUp>>();
const near = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) {
    const example = running.get(target);
    if (isIntersecting) example?.start();
    else example?.stop();
  }
}, { rootMargin: '300px 0px' });
for (const figure of document.querySelectorAll<HTMLElement>('[data-live]')) {
  running.set(figure, setUp(figure, examples[figure.dataset.live!]!));
  near.observe(figure);
}

document.addEventListener('click', async (event) => {
  const button = (event.target as Element).closest<HTMLButtonElement>('.copy');
  if (!button) return;
  try {
    await navigator.clipboard.writeText(button.previousElementSibling?.textContent ?? '');
    button.textContent = 'Copied';
  } catch {
    button.textContent = 'Select it instead';
  }
  setTimeout(() => { button.textContent = 'Copy'; }, 1600);
});

// The contents, and where you are in them -------------------------------------------------------------------------------

const wide = matchMedia('(min-width: 1000px)');
const contents = document.querySelector<HTMLDetailsElement>('.contents details')!;
const summary = contents.querySelector('summary')!;
const fold = (): void => { contents.open = wide.matches; };
wide.addEventListener('change', fold);
fold();
const links = new Map<Element, HTMLAnchorElement>();
for (const section of document.querySelectorAll('main > section')) {
  const link = Object.assign(document.createElement('a'), { href: `#${section.id}`, textContent: section.id === 'start' ? 'Start' : section.querySelector('h2')!.textContent });
  const item = document.createElement('li');
  item.append(link);
  contents.querySelector('ol')!.append(item);
  links.set(section, link);
}
contents.addEventListener('click', (event) => { if ((event.target as Element).closest('a')) fold(); });
document.addEventListener('click', (event) => { if (!wide.matches && !contents.contains(event.target as Node)) contents.open = false; });
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || wide.matches || !contents.open) return;
  contents.open = false;
  summary.focus();
});
function mark(section: Element): void {
  for (const link of links.values()) link.removeAttribute('aria-current');
  const link = links.get(section)!;
  link.setAttribute('aria-current', 'true');
  // On a phone the closed list says where you are.
  summary.textContent = section.id === 'start' ? 'On this page' : link.textContent;
}
const reading = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) if (isIntersecting) mark(target);
}, { rootMargin: '-18% 0px -78% 0px' });
for (const section of links.keys()) reading.observe(section);
// The last sections are too short to reach the reading line, so the end of the page counts for the last one.
const end = document.querySelector('footer')!;
links.set(end, [...links.values()].at(-1)!);
new IntersectionObserver(([entry]) => {
  if (entry?.isIntersecting && scrollY > 0) mark(end);
}, { threshold: 1 }).observe(end);

/** Links into a folded part open it. Links from before the changelog had its own page still arrive there. */
function arrive(): void {
  const id = decodeURIComponent(location.hash.slice(1));
  if (/^(changelog$|release-v)/.test(id)) return location.replace(`changelog/${location.hash}`);
  const moved: Record<string, string> = {
    introduction: 'start', structure: 'sections', position: 'look', 'icons-labels': 'sections', 'equal-width': 'sections', magnify: 'swiping', animations: 'swiping',
    rows: 'fit', more: 'fit', badges: 'popovers', 'scroll-compact': 'scrolling', contrast: 'scrolling', refraction: 'look', persistence: 'saving',
    'item-swipe-actions': 'item-swipe', 'item-swipe-progress': 'item-swipe',
  };
  const target = document.getElementById(moved[id] ?? id);
  if (!target) return;
  for (let folded = target.closest('details'); folded; folded = folded.parentElement!.closest('details')) folded.open = true;
  if (moved[id] || target.closest('details')) target.scrollIntoView();
}
addEventListener('hashchange', arrive);
arrive();

themeButton(document.querySelector<HTMLButtonElement>('#theme')!);
