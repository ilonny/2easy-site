/**
 * Stacking layers for the site header vs overlays (modals, chat, menu).
 * Keep in sync with CSS in globals.css (--site-header-z, --site-header-desktop-z,
 * --overlay-above-header-z, --site-menu-z) and `.site-nested-overlay-layer`.
 *
 * These are real CSS classes (not Tailwind z-[N] strings) so they always apply.
 *
 * The header is fixed below lg and sticky from lg up (except on editor and
 * lesson mode pages, where it scrolls with the page); its height is published
 * as `--site-header-h` so sticky elements can sit right under it.
 */

/** Fixed site header on mobile (`Header` / `.site-header-bar`). */
export const SITE_HEADER_Z_CLASS = "site-header-bar";

/** Sticky CTAs that must sit just below the pinned header. */
export const BELOW_SITE_HEADER_STICKY_TOP_CLASS =
  "top-[calc(var(--site-header-h)+8px)]";

/** Height of the pinned site header in layout pixels. */
export const getSiteHeaderHeight = () =>
  parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue(
      "--site-header-h",
    ),
  ) || 0;

/**
 * NextUI modal wrappers that must paint above the mobile header.
 * Default NextUI modal is z-50; mobile header is 60.
 */
export const OVERLAY_ABOVE_HEADER_Z_CLASS = "site-overlay-layer";

/**
 * Nested NextUI modals opened from inside another overlay (e.g. gap options
 * inside EditorRootModal). Always above `site-overlay-layer`, below the menu.
 */
export const NESTED_OVERLAY_Z_CLASS = "site-nested-overlay-layer";

/**
 * NextUI modal slots for a dialog opened on top of a `site-overlay-layer` sheet
 * (start-lesson student list is z-70). Default NextUI z-50 paints behind it.
 * `!items-center` beats placement "auto", which docks the dialog to the bottom.
 */
export const nestedOverlayModalClassNames = {
  backdrop: NESTED_OVERLAY_Z_CLASS,
  wrapper: `${NESTED_OVERLAY_Z_CLASS} !items-center`,
};
