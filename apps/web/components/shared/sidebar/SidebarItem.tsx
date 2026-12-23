"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSidebarCollapsed } from "@/lib/userLocalSettings/UserLocalSettingsProvider";
import { cn } from "@/lib/utils";

export default function SidebarItem({
  name,
  logo,
  path,
  className,
  linkClassName,
  style,
  collapseButton,
  right = null,
  dropHighlight = false,
  matchSubPaths = false,
  draggable,
  onLinkClick,
  onDragStart,
  onDragEnd,
  onDrop,
  onDragOver,
  onDragEnter,
  onDragLeave,
}: {
  name: string;
  logo: React.ReactNode;
  path: string;
  style?: React.CSSProperties;
  className?: string;
  linkClassName?: string;
  right?: React.ReactNode;
  collapseButton?: React.ReactNode;
  dropHighlight?: boolean;
  /** Also active on the pages under `path`, such as an import's own page. */
  matchSubPaths?: boolean;
  draggable?: boolean;
  onLinkClick?: React.MouseEventHandler<HTMLAnchorElement>;
  onDragStart?: React.DragEventHandler;
  onDragEnd?: React.DragEventHandler;
  onDrop?: React.DragEventHandler;
  onDragOver?: React.DragEventHandler;
  onDragEnter?: React.DragEventHandler;
  onDragLeave?: React.DragEventHandler;
}) {
  const currentPath = usePathname();
  const collapsed = useSidebarCollapsed();
  const isActive =
    path == currentPath ||
    (matchSubPaths && currentPath.startsWith(`${path}/`));
  return (
    <li
      className={cn(
        "relative flex justify-between rounded-lg text-sm transition-colors hover:bg-accent",
        isActive ? "bg-accent/50 text-foreground" : "text-muted-foreground",
        dropHighlight && "bg-accent ring-2 ring-primary",
        className,
      )}
      style={collapsed ? undefined : style}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDrop={onDrop}
      onDragOver={onDragOver}
      onDragEnter={onDragEnter}
      onDragLeave={onDragLeave}
    >
      <div className="flex min-w-0 flex-1 items-center">
        {!collapsed && collapseButton}
        <Link
          href={path}
          title={name}
          draggable={draggable ? false : undefined}
          onClick={onLinkClick}
          className={cn(
            "flex min-w-0 flex-1 items-center gap-x-2 rounded-[inherit] px-3 py-2",
            linkClassName,
            collapsed && "justify-center px-2 py-2",
          )}
        >
          {logo}
          {!collapsed && (
            <span title={name} className="min-w-0 truncate">
              {name}
            </span>
          )}
        </Link>
      </div>
      {!collapsed && right}
    </li>
  );
}
