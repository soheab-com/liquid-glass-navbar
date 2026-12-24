// Bars below colourful cards on a plain page, to check that their rims pick up the light around them.
import { mountLiquidGlassNavbar } from '../src/index.js';

const icon = (path: string) =>
  `<svg data-navbar-icon viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><path d="${path}"/></svg>`;
const item = (label: string, path: string, attributes = '') =>
  `<button type="button" ${attributes}>${icon(path)}<span data-navbar-label>${label}</span></button>`;
const bars = [...document.querySelectorAll<HTMLElement>('nav')].map((nav) => {
  nav.innerHTML =
    `<div data-navbar-section>${item('Home', 'M3 10 12 3l9 7v10h-6v-6H9v6H3z', 'aria-current="page"')}` +
    `${item('Schedule', 'M5 4h14v16H5zM5 9h14')}${item('Chats', 'M4 5h16v11H9l-5 4z')}</div>` +
    `<div data-navbar-section>${item('New', 'M12 5v14M5 12h14', 'data-navbar-action data-navbar-hide-label')}</div>`;
  return mountLiquidGlassNavbar(nav, {});
});
Object.assign(window, { bars });
document.documentElement.dataset.ready = 'true';
