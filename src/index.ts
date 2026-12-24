// Public entry point. Everything here is re-exported; the implementation lives in the modules it names.

export type { ScrollCompactOptions, ScrollSource } from './compact.js';
export { watchScrollDirection } from './compact.js';
export type { BackdropSignal, BackdropTone, ContrastOptions } from './contrast.js';
export type { NavbarHoverOptions } from './hover.js';
export { mountLiquidGlassNavbar } from './navbar.js';
export type { AnchoredPopover, AnchoredPopoverOptions, PopoverCloseReason, PopoverPlacement } from './popover.js';
export { createAnchoredPopover } from './popover.js';
export type { Spring, SpringOptions } from './spring.js';
// The springs the navbar moves with, for apps that want their own motion to match.
export { createSpring, rubberBand, rubberBanded } from './spring.js';
export type {
  ContextActionsOptions,
  EqualWidthOverflow,
  ItemVisibility,
  LiquidGlassNavbar,
  LiquidGlassNavbarOptions,
  NavbarAnimations,
  NavbarBackItem,
  NavbarBadge,
  NavbarBadgeStatus,
  NavbarCollapseOptions,
  NavbarColors,
  NavbarContextLook,
  NavbarContextPlacement,
  NavbarDoubleTapOptions,
  NavbarGlassOptions,
  NavbarItem,
  NavbarItemSwipeOptions,
  NavbarItemSwipeProgress,
  NavbarLayout,
  NavbarLensOptions,
  NavbarLensScale,
  NavbarLensStyle,
  NavbarMagnifyOptions,
  NavbarOverflowOptions,
  NavbarOverflowStyle,
  NavbarOverflowSurface,
  NavbarOverflowTrigger,
  NavbarPosition,
  NavbarSize,
  NavbarSwipeDirection,
  NavbarUpdateOptions,
  NavbarVisibleLimit,
} from './types.js';
