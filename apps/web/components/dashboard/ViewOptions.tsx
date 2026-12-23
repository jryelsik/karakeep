"use client";

import type { BookmarksLayoutTypes } from "@/lib/userLocalSettings/types";
import { createElement, useState } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipPortal,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useTranslation } from "@/lib/i18n/client";
import {
  COMPACT_GRID_COLUMN_STEPS,
  COMPACT_GRID_ICON_SIZES,
} from "@/lib/userLocalSettings/types";
import {
  useBookmarkLayout,
  useUserLocalSettings,
} from "@/lib/userLocalSettings/UserLocalSettingsProvider";
import {
  Check,
  Grip,
  Heading,
  Image,
  LayoutDashboard,
  LayoutGrid,
  LayoutList,
  List,
  LucideIcon,
  NotepadText,
  PanelTop,
  Settings,
  SquarePlus,
  Tag,
} from "lucide-react";

const iconMap: Record<BookmarksLayoutTypes, LucideIcon> = {
  masonry: LayoutDashboard,
  grid: LayoutGrid,
  list: LayoutList,
  compact: List,
  "compact-grid": Grip,
};

export default function ViewOptions() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const layout = useBookmarkLayout();
  const { settings, updateSettings } = useUserLocalSettings();
  const { gridColumns, compactGridColumns, compactGridIconSize, imageFit } =
    settings;
  const [tempColumns, setTempColumns] = useState<number | null>(null);
  const [tempCompactStepIndex, setTempCompactStepIndex] = useState<
    number | null
  >(null);
  const [tempIconSizeIndex, setTempIconSizeIndex] = useState<number | null>(
    null,
  );
  const compactStepIdx = (() => {
    const idx = COMPACT_GRID_COLUMN_STEPS.indexOf(
      compactGridColumns as (typeof COMPACT_GRID_COLUMN_STEPS)[number],
    );
    return idx >= 0 ? idx : 5;
  })();
  const iconSizeIdx = (() => {
    const idx = COMPACT_GRID_ICON_SIZES.indexOf(compactGridIconSize);
    return idx >= 0 ? idx : 1;
  })();
  const isCompactGrid = layout === "compact-grid";
  const showColumnSlider =
    layout === "grid" || layout === "masonry" || isCompactGrid;

  const handleLayoutChange = (newLayout: BookmarksLayoutTypes) => {
    if (pathname) {
      updateSettings({
        bookmarkGridLayout: newLayout,
        viewLayouts: { ...settings.viewLayouts, [pathname]: newLayout },
      });
    } else {
      updateSettings({ bookmarkGridLayout: newLayout });
    }
  };

  return (
    <DropdownMenu>
      {/* The tooltip goes outside the menu's trigger, which cancels the pointer
          press the tooltip closes on, so it sees the press first. */}
      <Tooltip delayDuration={100}>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" aria-label={t("view_options.title")}>
              <Settings className="size-[18px]" size={18} />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipPortal>
          <TooltipContent>{t("view_options.title")}</TooltipContent>
        </TooltipPortal>
      </Tooltip>
      <DropdownMenuContent className="w-56">
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          {t("view_options.layout")}
        </DropdownMenuLabel>
        {(Object.keys(iconMap) as BookmarksLayoutTypes[]).map((key) => (
          <DropdownMenuItem
            key={key}
            className="cursor-pointer"
            onSelect={(e) => {
              e.preventDefault();
              handleLayoutChange(key);
            }}
          >
            {createElement(iconMap[key])}
            <span>{t(`layouts.${key}`)}</span>
            {layout === key && <Check className="ml-auto" />}
          </DropdownMenuItem>
        ))}

        {showColumnSlider && (
          <>
            <DropdownMenuSeparator />
            <div className="px-2 pb-3 pt-1.5">
              <div className="mb-3 flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>{t("view_options.columns")}</span>
                <span>
                  {isCompactGrid
                    ? COMPACT_GRID_COLUMN_STEPS[
                        tempCompactStepIndex ?? compactStepIdx
                      ] === 0
                      ? t("view_options.unlimited")
                      : COMPACT_GRID_COLUMN_STEPS[
                          tempCompactStepIndex ?? compactStepIdx
                        ]
                    : (tempColumns ?? gridColumns)}
                </span>
              </div>
              {isCompactGrid ? (
                <>
                  <Slider
                    value={[tempCompactStepIndex ?? compactStepIdx]}
                    onValueChange={([value]) => setTempCompactStepIndex(value)}
                    onValueCommit={([value]) => {
                      setTempCompactStepIndex(null);
                      updateSettings({
                        compactGridColumns: COMPACT_GRID_COLUMN_STEPS[value],
                      });
                    }}
                    min={0}
                    max={COMPACT_GRID_COLUMN_STEPS.length - 1}
                    step={1}
                    className="w-full"
                  />
                  <div className="mb-3 mt-4 flex items-center justify-between text-xs font-medium text-muted-foreground">
                    <span>{t("view_options.icon_size")}</span>
                    <span>
                      {t(
                        `view_options.icon_sizes.${COMPACT_GRID_ICON_SIZES[tempIconSizeIndex ?? iconSizeIdx]}`,
                      )}
                    </span>
                  </div>
                  <Slider
                    value={[tempIconSizeIndex ?? iconSizeIdx]}
                    onValueChange={([value]) => setTempIconSizeIndex(value)}
                    onValueCommit={([value]) => {
                      setTempIconSizeIndex(null);
                      updateSettings({
                        compactGridIconSize: COMPACT_GRID_ICON_SIZES[value],
                      });
                    }}
                    min={0}
                    max={COMPACT_GRID_ICON_SIZES.length - 1}
                    step={1}
                    className="w-full"
                  />
                </>
              ) : (
                <Slider
                  value={[tempColumns ?? gridColumns]}
                  onValueChange={([value]) => setTempColumns(value)}
                  onValueCommit={([value]) => {
                    setTempColumns(null);
                    updateSettings({ gridColumns: value });
                  }}
                  min={1}
                  max={6}
                  step={1}
                  className="w-full"
                />
              )}
            </div>
          </>
        )}

        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          {t("view_options.display_options")}
        </DropdownMenuLabel>
        <div className="flex items-center justify-between px-2 py-1.5 max-sm:min-h-11">
          <Label
            htmlFor="show-notes"
            className="flex flex-1 cursor-pointer items-center gap-2 font-normal leading-normal"
          >
            <NotepadText className="size-4 text-muted-foreground" />
            <span>{t("view_options.show_note_previews")}</span>
          </Label>
          <Switch
            id="show-notes"
            checked={settings.showNotes}
            onCheckedChange={(showNotes) => updateSettings({ showNotes })}
          />
        </div>
        <div className="flex items-center justify-between px-2 py-1.5 max-sm:min-h-11">
          <Label
            htmlFor="show-tags"
            className="flex flex-1 cursor-pointer items-center gap-2 font-normal leading-normal"
          >
            <Tag className="size-4 text-muted-foreground" />
            <span>{t("view_options.show_tags")}</span>
          </Label>
          <Switch
            id="show-tags"
            checked={settings.showTags}
            onCheckedChange={(showTags) => updateSettings({ showTags })}
          />
        </div>
        <div className="flex items-center justify-between px-2 py-1.5 max-sm:min-h-11">
          <Label
            htmlFor="show-title"
            className="flex flex-1 cursor-pointer items-center gap-2 font-normal leading-normal"
          >
            <Heading className="size-4 text-muted-foreground" />
            <span>{t("view_options.show_title")}</span>
          </Label>
          <Switch
            id="show-title"
            checked={settings.showTitle}
            onCheckedChange={(showTitle) => updateSettings({ showTitle })}
          />
        </div>
        <div className="flex items-center justify-between px-2 py-1.5 max-sm:min-h-11">
          <Label
            htmlFor="show-new-item-card"
            className="flex flex-1 cursor-pointer items-center gap-2 font-normal leading-normal"
          >
            <SquarePlus className="size-4 text-muted-foreground" />
            <span>{t("view_options.show_new_item_card")}</span>
          </Label>
          <Switch
            id="show-new-item-card"
            checked={settings.showNewItemCard}
            onCheckedChange={(showNewItemCard) =>
              updateSettings({ showNewItemCard })
            }
          />
        </div>
        <div className="flex items-center justify-between px-2 py-1.5 max-sm:min-h-11">
          <Label
            htmlFor="show-list-header"
            className="flex flex-1 cursor-pointer items-center gap-2 font-normal leading-normal"
          >
            <PanelTop className="size-4 text-muted-foreground" />
            <span>{t("view_options.show_list_header")}</span>
          </Label>
          <Switch
            id="show-list-header"
            checked={settings.showListHeader}
            onCheckedChange={(showListHeader) =>
              updateSettings({ showListHeader })
            }
          />
        </div>

        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          {t("view_options.image_options")}
        </DropdownMenuLabel>
        <DropdownMenuItem
          className="cursor-pointer"
          onSelect={(e) => {
            e.preventDefault();
            updateSettings({ imageFit: "cover" });
          }}
        >
          <Image />
          <span>{t("view_options.image_fit_cover")}</span>
          {imageFit === "cover" && <Check className="ml-auto" />}
        </DropdownMenuItem>
        <DropdownMenuItem
          className="cursor-pointer"
          onSelect={(e) => {
            e.preventDefault();
            updateSettings({ imageFit: "contain" });
          }}
        >
          <Image />
          <span>{t("view_options.image_fit_contain")}</span>
          {imageFit === "contain" && <Check className="ml-auto" />}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
