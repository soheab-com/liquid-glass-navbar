import { mountLiquidGlassNavbar } from '@soheab-com/liquid-glass-navbar';
import type { Example } from '../example.js';

const UP = 'M12 19V5m-6 6 6-6 6 6';
const DOWN = 'M12 5v14m-6-6 6 6 6-6';

export const run: Example<{ position: 'top' | 'bottom' }> = ({ nav, stage, output, controls: { position } }) => {
  // #region
  const feed = stage.querySelector<HTMLElement>('.feed')!;
  const jump = nav.querySelector<HTMLButtonElement>('[data-navbar-item-swipe]')!;
  // Near the top the item offers Bottom; further down it offers Top.
  let edge: 'top' | 'bottom' = 'bottom';
  const show = () => {
    edge = feed.scrollTop < feed.clientHeight / 2 ? 'bottom' : 'top';
    jump.querySelector('[data-navbar-label]')!.textContent = edge === 'top' ? 'Top' : 'Bottom';
    jump.querySelector('[data-navbar-icon] path')!.setAttribute('d', edge === 'top' ? UP : DOWN);
    jump.setAttribute('aria-label', edge === 'top' ? 'Back to the top' : 'Go to the bottom');
  };
  const jumpTo = (to: 'top' | 'bottom', how: string) => {
    feed.scrollTo({ top: to === 'top' ? 0 : feed.scrollHeight, behavior: 'smooth' });
    output.value = `${how}: jumped to the ${to}`;
  };
  feed.addEventListener('scroll', show, { passive: true });
  show();
  output.value = 'Swipe up or down on Bottom, or tap it';

  const navbar = mountLiquidGlassNavbar(nav, {
    position,
    onSelect(item) {
      output.value = `Selected ${item.querySelector('[data-navbar-label]')?.textContent}`;
    },
    // A tap, Enter or Space, or releasing the lens on the item: do what it shows.
    onAction(item) {
      if (item === jump) jumpTo(edge, 'Picked');
    },
    // A swipe that starts on the item: its direction picks the edge.
    onItemSwipe(item, direction) {
      if (item === jump) jumpTo(direction === 'up' ? 'top' : 'bottom', `Swiped ${direction}`);
    },
  });
  // #endregion
  return navbar;
};
