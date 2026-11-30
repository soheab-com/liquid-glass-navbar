import { createSpring, mountLiquidGlassNavbar, type NavbarSwipeDirection, type Spring } from '@soheab-com/liquid-glass-navbar';
import type { Example } from '../example.js';

const icon = (path: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}" /></svg>`;

export const run: Example<{ show: 'swipe' | 'always'; indicator: boolean; bounce: number }> = ({
  nav,
  stage,
  output,
  controls: { show, indicator, bounce },
}) => {
  // #region
  const item = nav.querySelector<HTMLButtonElement>('[data-navbar-item-swipe]')!;
  // A round button for each direction New lists in data-navbar-item-swipe.
  const listed = item.getAttribute('data-navbar-item-swipe')!.split(' ');
  const actions = {
    up: { label: 'Take a photo', path: 'M4 7h4l2-3h4l2 3h4v12H4zm8 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8z' },
    down: { label: 'Write a note', path: 'M5 19h4L19 9l-4-4L5 15zm9-13 4 4' },
  };
  const buttons = new Map<NavbarSwipeDirection, { button: HTMLButtonElement; scale: Spring }>();
  for (const [direction, { label, path }] of Object.entries(actions) as ['up' | 'down', (typeof actions)['up']][]) {
    if (!listed.includes(direction)) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'dd-orbit';
    button.dataset.hint = `Swipe ${direction}`;
    button.setAttribute('aria-label', label);
    button.innerHTML = icon(path);
    // Its size is a spring: it grows with a swipe, pops when it fires and shrinks away. Hidden at 0.
    const scale = createSpring(
      show === 'always' ? 1 : 0,
      (value) => {
        button.style.scale = String(Math.max(0, value));
        button.hidden = value <= 0.01;
      },
      { dampingRatio: bounce, precision: 0.001 },
    );
    scale.set(scale.value);
    button.addEventListener('click', () => fire(direction, 'Tapped'));
    buttons.set(direction, { button, scale });
    stage.append(button);
  }

  let hideTimer = 0;
  // Pop the button, then (unless they're always shown) let it shrink away.
  function fire(direction: NavbarSwipeDirection, how: string) {
    const entry = buttons.get(direction);
    if (!entry) return;
    entry.scale.to(1, 9);
    output.value = `${how}: ${entry.button.getAttribute('aria-label')}`;
    if (show === 'swipe') hideAll(700);
  }
  function hideAll(after = 0) {
    clearTimeout(hideTimer);
    hideTimer = window.setTimeout(() => buttons.forEach(({ scale }) => scale.to(0)), after);
  }

  // Keep the buttons above and below New as the bar lays out, far enough out for the arrow to point at them.
  function place() {
    const area = stage.getBoundingClientRect();
    const box = item.getBoundingClientRect();
    for (const [direction, { button }] of buttons) {
      button.style.left = `${box.left - area.left + box.width / 2}px`;
      button.style.top = `${direction === 'up' ? box.top - area.top - 44 : box.bottom - area.top + 44}px`;
      button.style.translate = direction === 'up' ? '-50% -100%' : '-50% 0';
      button.style.transformOrigin = direction === 'up' ? '50% 100%' : '50% 0';
    }
  }

  const navbar = mountLiquidGlassNavbar(nav, {
    itemSwipe: { indicator },
    onSelect(tab) {
      output.value = `Selected ${tab.querySelector('[data-navbar-label]')?.textContent}`;
    },
    // A tap on New (or Enter) shows both buttons, so they can be tapped or reached with the keyboard.
    onAction(action) {
      if (action !== item) return;
      output.value = 'Tapped New: pick an action';
      clearTimeout(hideTimer);
      buttons.forEach(({ scale }) => scale.to(1));
      if (show === 'swipe') hideAll(4000);
    },
    // While swiping, the button on that side grows with the finger and is full size once letting go would count.
    onItemSwipeProgress(_, progress) {
      if (show === 'always') return;
      clearTimeout(hideTimer);
      if (!progress) return hideAll(150);
      for (const [direction, { scale }] of buttons) {
        if (direction !== progress.direction) scale.to(0);
        else if (progress.ready) scale.to(1);
        else scale.set(progress.progress * 0.8);
      }
    },
    onItemSwipe(_, direction) {
      fire(direction, 'Swiped');
    },
    onResize: place,
  });
  place();
  output.value = 'Swipe up or down on New';
  // #endregion
  return navbar;
};
