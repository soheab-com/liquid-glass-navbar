// The docs' reference, from the navbar's own types, so it can't fall behind them.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import ts from 'typescript';
import { color, escape } from './src/docs/highlight.mjs';

// What the types don't say in a comment.
const notes = {
  onSelect: 'A tab was picked.', onAction: 'An action was picked.', autoSelect: '`false` leaves `aria-current` to you.',
  enabled: 'Return `false` to switch the glass off, for example in another theme.', position: 'Pins the bar to an edge of the screen. Leave it out to place it yourself.',
  labels: '`false` shows icons only.', equalWidth: 'Every tab as wide as the widest.', equalWidthOverflow: 'When equal widths don’t fit: go back to `natural` ones, `truncate` labels, or let the bar `grow`.',
  background: 'Any CSS background to tint the glass.', transparency: 'From 0, solid, to 100, clear.', colors: 'Colours of selected and other items.', lens: 'The highlight behind the current tab.',
  reorderable: 'Lets people reorder tabs.', onReorder: 'Tabs were put in another order.', onCollapse: 'Rows were folded away or opened.', onCompactChange: 'The labels went away or came back.',
  collapsible: 'Rows that fold away behind a chevron.', sync: 'Looks at the bar again after you changed its markup or theme.', destroy: 'Removes everything the bar added.',
  setPosition: 'Another edge, or your own layout.', setLabels: 'Shows or hides all labels.', setEqualWidth: 'Turns equal widths on or off.', setBackground: 'Without a value: back to the theme.',
  setTransparency: 'Without a value: back to the theme.', setColors: 'Without a value: back to the theme.', refreshColors: 'Takes over new theme colours while the highlight is moving.',
  setCollapsed: 'Folds the rows away or opens them.', collapsed: 'Whether they’re folded away.', setItemHidden: 'Hides an item or shows it again.', setItemVisibility: 'Hides an item’s icon or label.',
  setReorderMode: 'Lets people drag tabs.', reorder: 'Sets the order of a section.', setLayout: 'One row, rows in one pill, or a pill per row.', setOverflow: 'Changes More or turns it off.',
  openOverflow: 'Opens More.', closeOverflow: 'Closes More.', setCompact: 'Shows icons only, or labels too.', setScrollCompact: 'Starts or stops following the scrolling.', compact: 'Icons only.',
  setContrast: 'Turns adapting on, off, or changes it.', contextActive: 'Whether temporary actions are showing.', setMagnify: 'Turns it on, off, or changes it.', setAnimations: 'Turns them on, off, or changes them.',
};
const prose = (text) => escape(text.replace(/\s+/g, ' ').trim()).replace(/`([^`]+)`/g, '<code>$1</code>');

export async function readApi(root) {
  const entry = path.resolve(root, 'dist/index.d.ts');
  const program = ts.createProgram([entry], { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler });
  const checker = program.getTypeChecker();
  const module = checker.getSymbolAtLocation(program.getSourceFile(entry));
  const types = new Map(checker.getExportsOfModule(module).map((exported) => {
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    return [exported.name, symbol.valueDeclaration ?? symbol.declarations[0]];
  }));
  const doc = (node) => ts.getJSDocCommentsAndTags(node).map((part) => ts.getTextOfJSDocComment(part.comment) ?? '').join(' ');

  function members(name) {
    const type = types.get(name);
    if (!type) return [];
    if (!ts.isInterfaceDeclaration(type)) return [{ key: name, type: type.type?.getText() ?? type.getText(), about: doc(type) }];
    return type.members.map((member) => {
      const key = member.name.getText();
      const text = member.getText().replace(/^readonly /, '').replace(/;$/, '').replace(/\s+/g, ' ');
      return { key, type: ts.isMethodSignature(member) ? text : text.replace(/^[\w$]+\??:\s*/, ''), about: doc(member) };
    });
  }
  const used = { options: new Set(), methods: new Set() };
  const owners = { options: 'LiquidGlassNavbarOptions', methods: 'LiquidGlassNavbar' };
  const row = ({ key, type, about }, known) => `<div class="member"><dt><code>${key}</code></dt><dd><code class="type">${color(type, 'ts')}</code>${about || (known && notes[key]) ? `<p>${prose(about || notes[key])}</p>` : ''}</dd></div>`;
  const count = (n) => `${n} ${n === 1 ? 'entry' : 'entries'}`;
  const fold = (title, groups) => {
    const filled = groups.filter(([, rows]) => rows.length);
    if (!filled.length) return '';
    return `<details class="api"><summary>${title}<span>${count(filled.reduce((sum, [, rows]) => sum + rows.length, 0))}</span></summary>${filled
      .map(([name, rows, known]) => `<h3>${name}</h3><dl>${rows.map((entry) => row(entry, known)).join('')}</dl>`).join('')}</details>`;
  };
  const labels = { options: 'Options', methods: 'Methods' };
  const pick = (kind, wanted) => members(owners[kind]).filter(({ key }) => wanted(key));

  return {
    /** `options: a b | methods: c | types: D`. */
    section(text) {
      return fold('Options and methods', text.split('|').flatMap((part) => {
        const [kind, names] = part.split(':').map((value) => value.trim());
        const list = names.split(/\s+/);
        if (kind === 'types') return list.map((name) => [`<code>${name}</code>`, members(name), false]);
        for (const name of list) {
          if (!members(owners[kind]).some(({ key }) => key === name)) throw new Error(`The docs name ${name}, which isn't in ${owners[kind]}.`);
          used[kind].add(name);
        }
        return [[labels[kind], pick(kind, (key) => list.includes(key)), true]];
      }));
    },
    /** Whatever no section mentions, so a new option is in the docs from its first release. */
    rest: () => fold('Other options and methods', Object.keys(owners).map((kind) => [labels[kind], pick(kind, (key) => !used[kind].has(key)), true])),
    async exports() {
      const list = [...types].sort(([a], [b]) => a.localeCompare(b));
      const html = list.map(([name, node]) => {
        const text = ts.isFunctionDeclaration(node) ? node.getText().replace(/^(export )?declare /, '') : node.getText().replace(/^export (declare )?/, '');
        return `<details id="api-${name}"><summary><code>${name}</code></summary><pre tabindex="0"><code>${color(text, 'ts')}</code></pre></details>`;
      }).join('');
      return { html, count: list.length };
    },
    async variables() {
      const css = await readFile(path.join(root, 'dist/navbar.css'), 'utf8');
      return [...new Set(css.match(/--(?:lg-nav|lg-popover)-[\w-]+/g))].sort();
    },
  };
}
