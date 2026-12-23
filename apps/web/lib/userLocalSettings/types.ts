import { z } from "zod";

export const USER_LOCAL_SETTINGS_COOKIE_NAME = "hoarder-user-local-settings";

const zBookmarkGridLayout = z.enum([
  "grid",
  "list",
  "masonry",
  "compact",
  "compact-grid",
]);
export type BookmarksLayoutTypes = z.infer<typeof zBookmarkGridLayout>;

export const COMPACT_GRID_COLUMN_STEPS = [
  1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 0,
] as const;

export const COMPACT_GRID_ICON_SIZES = [
  "tiny",
  "small",
  "medium",
  "large",
  "huge",
] as const;
export const zCompactGridIconSize = z.enum(COMPACT_GRID_ICON_SIZES);
export type CompactGridIconSize = z.infer<typeof zCompactGridIconSize>;

export const zUserLocalSettings = z.object({
  bookmarkGridLayout: zBookmarkGridLayout.optional().default("list"),
  viewLayouts: z.record(z.string(), zBookmarkGridLayout).optional().default({}),
  lang: z.string().optional().default("en"),
  gridColumns: z.number().min(1).max(6).optional().default(3),
  compactGridColumns: z.number().min(0).max(12).optional().default(6),
  compactGridIconSize: zCompactGridIconSize.optional().default("small"),
  showNotes: z.boolean().optional().default(false),
  showTags: z.boolean().optional().default(true),
  showTitle: z.boolean().optional().default(true),
  showNewItemCard: z.boolean().optional().default(true),
  showListHeader: z.boolean().optional().default(true),
  imageFit: z.enum(["cover", "contain"]).optional().default("cover"),
  sidebarCollapsed: z.boolean().optional().default(false),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

export type UserLocalSettings = z.infer<typeof zUserLocalSettings>;

export function parseUserLocalSettings(str: string | undefined) {
  try {
    return zUserLocalSettings.parse(JSON.parse(str ?? "{}"));
  } catch {
    return defaultUserLocalSettings();
  }
}

export function defaultUserLocalSettings() {
  return zUserLocalSettings.parse({});
}
