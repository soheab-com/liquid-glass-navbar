import { mountLiquidGlassNavbar } from '@soheab-com/liquid-glass-navbar';
import '@soheab-com/liquid-glass-navbar/navbar.css';
import './start.css';

const nav = document.querySelector<HTMLElement>('#bar')!;
const start = nav.querySelector('a')!;
const bar = mountLiquidGlassNavbar(nav, { position: 'bottom', magnify: true, animations: true });
start.addEventListener('click', (event) => event.preventDefault());
// Coming back with the browser's Back button restores the page as it was left: on the link that was followed.
addEventListener('pageshow', (event) => { if (event.persisted) bar.select(start); });
