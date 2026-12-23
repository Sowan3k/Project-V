import type { ReactNode } from 'react'

/**
 * Page layout primitives.
 *
 * Two rules, and the second is the one that was being broken:
 *
 * **1. Centre the application canvas, not every component.** Before this existed, each page
 * picked its own `max-w-*` — 2xl for the landing page, 3xl for search, 4xl for a route, 5xl
 * for the header and footer — and centred it independently. The header and the content it sat
 * above therefore had *different* left edges, so the interface had no stable vertical axis at
 * any viewport width. Wide screens were mostly unused, and a route with a wrapping road had
 * less room than the header above it.
 *
 * **2. A narrower column is a reading measure, not a page width.** Long prose genuinely wants
 * ~65 characters. Search results, ribbons and roads do not, and forcing them through the same
 * container is how a route-oriented product ends up looking like a blog.
 *
 * So: `PageCanvas` establishes the axis — one width, one gutter, used by the header, every
 * page and the footer alike. `ContentColumn` constrains a *region* inside that canvas and
 * aligns it to the canvas gutter rather than re-centring it, so the axis survives.
 *
 * Not a design system. These are the structural primitives that later typography and colour
 * work can build on without first having to undo a narrow generic page.
 */

/** One gutter, everywhere. Changing it moves the whole interface together, which is the point. */
export const PAGE_GUTTER = 'px-5 sm:px-8 lg:px-10'

/** The header, the footer and an open band. It stops only where a row gets too long to follow. */
export const PAGE_CANVAS = 'w-full max-w-[1760px]'

/**
 * How wide a region of content should be.
 *
 * Named by what the content *is*, not by a number, so a later change to the measure is one
 * edit rather than a search for every page that happened to use the same magic width.
 */
export type ContentWidth =
  /** Route-oriented screens: roads, comparisons, anything that wants horizontal room. */
  | 'canvas'
  /** Search results, ribbon lists, wide tables. */
  | 'wide'
  /** Forms and general screens. */
  | 'normal'
  /** Long prose. A measure, not a page width. */
  | 'reading'

const WIDTH: Record<ContentWidth, string> = {
  canvas: 'w-full',
  wide: 'w-full max-w-5xl',
  normal: 'w-full max-w-3xl',
  reading: 'w-full max-w-[68ch]',
}

/**
 * The application canvas: the single element that owns page gutters and overall width.
 *
 * A page is a sheet over the moving ground, so its words never sit on the flowers. `narrow` is
 * for a form or a single column. `none` is the open canvas of the footer and the landing page,
 * which bring their own surfaces.
 */
export function PageCanvas({
  children,
  className = '',
  as: Component = 'div',
  sheet = 'wide',
}: {
  children: ReactNode
  className?: string
  as?: 'div' | 'header' | 'footer' | 'nav' | 'section'
  sheet?: 'wide' | 'narrow' | 'none'
}) {
  if (sheet === 'none') {
    return <Component className={`${PAGE_CANVAS} ${PAGE_GUTTER} ${className}`}>{children}</Component>
  }
  return (
    <Component data-sheet={sheet} className={`vx-sheet ${PAGE_GUTTER} ${className}`}>
      {children}
    </Component>
  )
}

/**
 * A width-constrained region *inside* the canvas.
 *
 * Left-aligned by default: re-centring a narrow column inside a wide canvas is exactly what
 * breaks the axis. `centred` exists for the rare screen that genuinely is only reading matter.
 */
export function ContentColumn({
  children,
  width = 'normal',
  centred = false,
  className = '',
}: {
  children: ReactNode
  width?: ContentWidth
  centred?: boolean
  className?: string
}) {
  return (
    <div className={`${WIDTH[width]} ${centred ? 'mx-auto' : ''} ${className}`}>{children}</div>
  )
}

/**
 * A grid that reflows through **three** compositions rather than two — Phase 12.
 *
 * ─────────────────────────────────────────────────────────────────────────────────────────
 * Until Phase 12 this went straight from one column to twelve at `lg` (1024px), which meant
 * everything from 640px to 1023px — every tablet in portrait, and a good many in landscape —
 * got the *phone* layout: one column, panels full width, half the screen unused. That is the
 * same failure as a scaled-down desktop, in the other direction, and CLAUDE.md §7.2 asks for
 * regions that "reflow and stack", not for two states with a wasteland between them.
 *
 * So there is a middle composition at `md` (768px), on a **six**-column grid. Six rather than
 * twelve is deliberate: a tablet has room for two panels side by side and not for three, and
 * a twelve-column grid at that width would tempt a 7/5 split into columns too narrow to read.
 *
 * Each region maps its desktop span to a tablet one, and the mapping is a judgement about
 * what needs width rather than arithmetic:
 *
 *   span 4, 5, 6  →  half the tablet width. Panels, summaries, side rails: they pair well.
 *   span 7, 8, 12 →  the full tablet width. These are the regions holding a road, a step's
 *                    detail or a comparison, and half a tablet is not enough for any of them.
 */
export function PageGrid({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={`grid grid-cols-1 gap-8 md:grid-cols-6 md:gap-8 lg:grid-cols-12 lg:gap-10 ${className}`}
    >
      {children}
    </div>
  )
}

/**
 * A region within `PageGrid`. `span` is the desktop column count out of 12.
 *
 * ─────────────────────────────────────────────────────────────────────────────────────────
 * **`tablet` overrides the default mapping, out of six — Phase 12F.**
 *
 * The default rule below is a good general one and stays: a panel pairs, a road takes the
 * width. But it produces a specific failure for the commonest composition in this product,
 * which is a body of 8 beside a rail of 4. Both map to a full tablet row, so at 768px the
 * body fills the row, the rail drops beneath it and fills *half* of the next one, and the
 * other half is empty. That is not a stacked layout and it is not a two-panel one; it is a
 * desktop layout with a hole in it, and it is precisely what Phase 12F's "a genuinely
 * two-panel tablet composition" is about.
 *
 * The fix is not a different global rule, because there is no global rule that is right for
 * both a road-beside-a-rail and a hero-beside-an-illustration: 8+4 wants 4+2 at tablet, and
 * the landing page's 5+7 wants 3+3, since a 28px headline in a third of 768px is cramped.
 * So the composition that wants two panels **says so**, and the default handles the rest.
 */
export function GridRegion({
  children,
  span,
  tablet,
  className = '',
}: {
  children: ReactNode
  span: 4 | 5 | 6 | 7 | 8 | 12
  /** Tablet column count out of **6**. Omit to use the default mapping below. */
  tablet?: 2 | 3 | 4 | 6
  className?: string
}) {
  // Written out rather than computed, so both breakpoints are literal class names Tailwind
  // can see. A template-built class name is a class name Tailwind does not generate.
  const tabletSpans: Record<number, string> = {
    2: 'md:col-span-2',
    3: 'md:col-span-3',
    4: 'md:col-span-4',
    6: 'md:col-span-6',
  }
  const spans: Record<number, string> = {
    4: `${tablet === undefined ? 'md:col-span-3' : tabletSpans[tablet]} lg:col-span-4`,
    5: `${tablet === undefined ? 'md:col-span-3' : tabletSpans[tablet]} lg:col-span-5`,
    6: `${tablet === undefined ? 'md:col-span-3' : tabletSpans[tablet]} lg:col-span-6`,
    7: `${tablet === undefined ? 'md:col-span-6' : tabletSpans[tablet]} lg:col-span-7`,
    8: `${tablet === undefined ? 'md:col-span-6' : tabletSpans[tablet]} lg:col-span-8`,
    12: `${tablet === undefined ? 'md:col-span-6' : tabletSpans[tablet]} lg:col-span-12`,
  }
  /**
   * `min-w-0` is load-bearing, not tidiness.
   *
   * A grid child defaults to `min-width: auto`, which refuses to shrink below its content —
   * so one wide descendant (a road, a long unbroken value, a table) pushes the whole page
   * sideways instead of scrolling inside its own container. That is the 4px horizontal
   * overflow the Phase 12 E2E caught at 360px, and it is the standard cause.
   */
  return <div className={`min-w-0 ${spans[span] ?? ''} ${className}`}>{children}</div>
}
