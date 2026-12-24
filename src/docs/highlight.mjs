// Colours code, both while building the page and when an example's controls change it.
const rules = {
  ts: /(?<comment>\/\/.*)|(?<string>'[^'\n]*'|`[^`]*`)|(?<number>\b\d[\d.]*\b)|(?<keyword>\b(?:import|from|const|let|if|return|for|of|new|await|async|true|false|null|function)\b)|(?<name>[A-Za-z_$][\w$]*(?=\())|(?<key>[A-Za-z_$][\w$]*(?=\??:\s))/g,
  html: /(?<comment><!--.*?-->)|(?<string>"[^"]*")|(?<keyword><\/?[a-z]+|\/?>)|(?<key>\b[a-z][a-z-]*(?=[=\s>]))/g,
  sh: /(?<string>'[^']*')|(?<name>^npm)/g,
};
export const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function color(text, language) {
  let html = '', last = 0;
  // In markup, words between tags are text rather than attributes.
  const inTag = (at) => language !== 'html' || text.lastIndexOf('<', at) > text.lastIndexOf('>', at - 1);
  for (const match of text.matchAll(rules[language])) {
    const [kind] = Object.entries(match.groups).find(([, value]) => value !== undefined);
    if (kind === 'key' && !inTag(match.index)) continue;
    html += `${escape(text.slice(last, match.index))}<i class="c-${kind}">${escape(match[0])}</i>`;
    last = match.index + match[0].length;
  }
  return html + escape(text.slice(last));
}
