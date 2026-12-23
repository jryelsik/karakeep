"use client";

import { createContext, useContext, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { parse, serialize } from "hono/utils/cookie";

import type {
  BookmarksLayoutTypes,
  CompactGridIconSize,
  UserLocalSettings,
} from "./types";
import {
  parseUserLocalSettings,
  USER_LOCAL_SETTINGS_COOKIE_NAME,
} from "./types";

export const COMPACT_GRID_SIZE_METRICS: Record<
  CompactGridIconSize,
  {
    tileWidth: number;
    gap: number;
    boxClass: string;
    faviconPx: number;
    faviconClass: string;
    fallbackIconClass: string;
    titleClass: string;
  }
> = {
  tiny: {
    tileWidth: 64,
    gap: 12,
    boxClass: "size-9 rounded-lg",
    faviconPx: 20,
    faviconClass: "size-5",
    fallbackIconClass: "size-4",
    titleClass: "text-[10px]",
  },
  small: {
    tileWidth: 76,
    gap: 16,
    boxClass: "size-12 rounded-xl",
    faviconPx: 28,
    faviconClass: "size-7",
    fallbackIconClass: "size-6",
    titleClass: "text-[11px]",
  },
  medium: {
    tileWidth: 100,
    gap: 20,
    boxClass: "size-16 rounded-2xl",
    faviconPx: 36,
    faviconClass: "size-9",
    fallbackIconClass: "size-8",
    titleClass: "text-xs",
  },
  large: {
    tileWidth: 120,
    gap: 24,
    boxClass: "size-20 rounded-2xl",
    faviconPx: 44,
    faviconClass: "size-11",
    fallbackIconClass: "size-10",
    titleClass: "text-xs",
  },
  huge: {
    tileWidth: 140,
    gap: 28,
    boxClass: "size-24 rounded-3xl",
    faviconPx: 56,
    faviconClass: "size-14",
    fallbackIconClass: "size-12",
    titleClass: "text-sm",
  },
};

const UserLocalSettingsCtx = createContext<{
  settings: UserLocalSettings;
  updateSettings: (changes: Partial<UserLocalSettings>) => boolean;
} | null>(null);

const settingsChanges = new EventTarget();

function subscribe(onChange: () => void) {
  settingsChanges.addEventListener("change", onChange);
  return () => settingsChanges.removeEventListener("change", onChange);
}

function readSettingsCookie() {
  const name = USER_LOCAL_SETTINGS_COOKIE_NAME;
  try {
    return parse(document.cookie, name)[name];
  } catch {
    // Cookie access can be denied by the browser.
    return undefined;
  }
}

export function UserLocalSettingsProvider({
  initialSettings,
  children,
}: {
  initialSettings: UserLocalSettings;
  children: React.ReactNode;
}) {
  const router = useRouter();
  // A refresh can pick up another tab's edits or arrive after a newer local edit.
  // Use the current cookie for display settings once hydration is complete.
  const cookie = useSyncExternalStore(
    subscribe,
    readSettingsCookie,
    () => undefined,
  );
  const displaySettings = cookie
    ? parseUserLocalSettings(cookie)
    : initialSettings;

  function updateSettings(changes: Partial<UserLocalSettings>) {
    // Merge with the latest cookie so consecutive edits and other tabs are preserved.
    const current = parseUserLocalSettings(readSettingsCookie());
    const value = JSON.stringify({ ...current, ...changes });
    try {
      document.cookie = serialize(USER_LOCAL_SETTINGS_COOKIE_NAME, value, {
        path: "/",
        maxAge: 34560000, // 400 days
        sameSite: "lax",
      });
    } catch {
      return false;
    }

    // Browsers can silently ignore a cookie write.
    if (readSettingsCookie() !== value) {
      return false;
    }

    settingsChanges.dispatchEvent(new Event("change"));
    if ("lang" in changes || "sortOrder" in changes) {
      router.refresh();
    }
    return true;
  }

  // Language and sort order must match the server-rendered translations and bookmarks.
  const { lang, sortOrder } = initialSettings;
  return (
    <UserLocalSettingsCtx.Provider
      value={{
        settings: { ...displaySettings, lang, sortOrder },
        updateSettings,
      }}
    >
      {children}
    </UserLocalSettingsCtx.Provider>
  );
}

export function useUserLocalSettings() {
  const context = useContext(UserLocalSettingsCtx);
  if (!context) {
    throw new Error("useUserLocalSettings requires UserLocalSettingsProvider");
  }
  return context;
}

export function useBookmarkDisplaySettings() {
  const { settings } = useUserLocalSettings();
  return {
    showNotes: settings.showNotes,
    showTags: settings.showTags,
    showTitle: settings.showTitle,
    showNewItemCard: settings.showNewItemCard,
    showListHeader: settings.showListHeader,
    imageFit: settings.imageFit,
  };
}

export function getDefaultLayoutForPath(
  pathname: string | null | undefined,
): BookmarksLayoutTypes {
  return pathname === "/dashboard/favourites" ? "compact-grid" : "list";
}

export function useBookmarkLayout() {
  const { settings } = useUserLocalSettings();
  const pathname = usePathname();
  if (pathname && settings.viewLayouts?.[pathname]) {
    return settings.viewLayouts[pathname];
  }
  return getDefaultLayoutForPath(pathname);
}

export function useGridColumns() {
  const { settings } = useUserLocalSettings();
  return settings.gridColumns;
}

export function useCompactGridColumns() {
  const { settings } = useUserLocalSettings();
  return settings.compactGridColumns;
}

export function useCompactGridIconSize() {
  const { settings } = useUserLocalSettings();
  return settings.compactGridIconSize;
}

export function useIsSidebarCollapsible() {
  const pathname = usePathname();
  return !pathname?.startsWith("/settings") && !pathname?.startsWith("/admin");
}

export function useSidebarCollapsed() {
  const { settings } = useUserLocalSettings();
  const collapsible = useIsSidebarCollapsible();
  return collapsible ? settings.sidebarCollapsed : false;
}

export function useSortOrder() {
  const { settings } = useUserLocalSettings();
  return settings.sortOrder;
}

export function bookmarkLayoutSwitch<T>(
  layout: BookmarksLayoutTypes,
  data: Record<BookmarksLayoutTypes, T>,
) {
  return data[layout];
}

export function useBookmarkLayoutSwitch<T>(
  data: Record<BookmarksLayoutTypes, T>,
) {
  const layout = useBookmarkLayout();
  return data[layout];
}
