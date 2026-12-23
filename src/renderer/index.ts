/**
 * The renderer's public surface. It may not import from seed, content or destination modules;
 * the ESLint rule `vindeshi/renderer-import-boundary` enforces that (invariant 24).
 */
export { Ribbon, ResponsiveRoad, Road } from './route-visual'
export type { RouteAnnotations, RouteVisualProps, RouteVisualStrings } from './route-visual'
export { DAYS_PER_MONTH, RIBBON, RIBBON_NARROW, ROAD, ROAD_NARROW, labelLines, layout } from './layout'
export type { Density, Layout, PlacedEdge, PlacedNode } from './layout'
export { CATEGORY_STYLE, CategoryIcon, OWN_ICON, OWN_TONE, stageStyle, type CategoryStyle } from './primitives'
