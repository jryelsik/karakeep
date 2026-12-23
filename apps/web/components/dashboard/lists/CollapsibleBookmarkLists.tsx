"use client";

import { useEffect, useRef, useState } from "react";
import { Collapsible, CollapsibleContent } from "@/components/ui/collapsible";
import { FullPageSpinner } from "@/components/ui/full-page-spinner";
import { useSortOrderStore } from "@/lib/store/useSortOrderStore";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { useBookmarkLists } from "@karakeep/shared-react/hooks/lists";
import { useTRPC } from "@karakeep/shared-react/trpc";
import { ZBookmarkList } from "@karakeep/shared/types/lists";
import { ZBookmarkListTreeNode } from "@karakeep/shared/utils/listUtils";

type RenderFunc = (params: {
  node: ZBookmarkListTreeNode;
  level: number;
  open: boolean;
  onOpenChange: (open: boolean, options?: { fromLinkClick?: boolean }) => void;
  numBookmarks?: number;
  groupKey: string;
  siblingIds: string[];
}) => React.ReactNode;

type IsOpenFunc = (list: ZBookmarkListTreeNode) => boolean;

function sortListNodes(
  nodes: ZBookmarkListTreeNode[],
  savedOrder: string[] | undefined,
): ZBookmarkListTreeNode[] {
  const alpha = [...nodes].sort((a, b) =>
    a.item.name.localeCompare(b.item.name),
  );
  if (!savedOrder?.length) return alpha;
  const pos = new Map(savedOrder.map((id, i) => [id, i]));
  return [...alpha].sort((a, b) => {
    const ia = pos.get(a.item.id);
    const ib = pos.get(b.item.id);
    if (ia === undefined && ib === undefined) return 0;
    if (ia === undefined) return 1;
    if (ib === undefined) return -1;
    return ia - ib;
  });
}

const OPEN_LISTS_STORAGE_KEY = "karakeep-open-lists";

function readOpenListIdsFromStorage(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const stored = localStorage.getItem(OPEN_LISTS_STORAGE_KEY);
    const parsed: unknown = stored ? JSON.parse(stored) : [];
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((id): id is string => typeof id === "string"));
  } catch {
    return new Set();
  }
}

function writeOpenListIdsToStorage(ids: Set<string>): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(OPEN_LISTS_STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    // storage full or unavailable -> fall back to session-only behavior.
  }
}

function collectSubtreeIds(node: ZBookmarkListTreeNode): string[] {
  return node.children.flatMap((l) => [l.item.id, ...collectSubtreeIds(l)]);
}

function hasStoredOpenDescendant(
  node: ZBookmarkListTreeNode,
  ids: Set<string>,
): boolean {
  return node.children.some(
    (l) => ids.has(l.item.id) || hasStoredOpenDescendant(l, ids),
  );
}

function ListItem({
  node,
  render,
  level,
  className,
  isOpenFunc,
  listStats,
  indentOffset,
  groupKey,
  siblingIds,
  customListOrders,
  persistOpenState,
}: {
  node: ZBookmarkListTreeNode;
  render: RenderFunc;
  isOpenFunc: IsOpenFunc;
  listStats?: Map<string, number>;
  level: number;
  indentOffset: number;
  persistOpenState: boolean;
  className?: string;
  groupKey: string;
  siblingIds: string[];
  customListOrders: Record<string, string[]>;
}) {
  // Not the most efficient way to do this, but it works for now
  const isAnyChildOpen = (
    node: ZBookmarkListTreeNode,
    isOpenFunc: IsOpenFunc,
  ): boolean => {
    if (isOpenFunc(node)) {
      return true;
    }
    return node.children.some((l) => isAnyChildOpen(l, isOpenFunc));
  };

  // Initial render must match the server (which can't read localStorage),
  // so stored opens are applied in the effect below, after hydration.
  const [open, setOpen] = useState(false);
  const skipNextAutoOpenRef = useRef(false);

  // clicks persist (storage), route derivations dont: the effect below
  // may open rows for the current route without writing anything.
  // folding a row also forgets its subtree: a stored-open descendant
  // would otherwise force this row back open on the next load,
  // against the explicit fold.
  const handleOpenChange = (
    nextOpen: boolean,
    options?: { fromLinkClick?: boolean },
  ) => {
    if (!nextOpen && options?.fromLinkClick && !isOpenFunc(node)) {
      skipNextAutoOpenRef.current = true;
    }
    setOpen(nextOpen);
    if (!persistOpenState) return;
    const ids = readOpenListIdsFromStorage();
    if (nextOpen) {
      ids.add(node.item.id);
    } else {
      ids.delete(node.item.id);
      for (const id of collectSubtreeIds(node)) {
        ids.delete(id);
      }
    }
    writeOpenListIdsToStorage(ids);
  };
  useEffect(() => {
    if (skipNextAutoOpenRef.current) {
      skipNextAutoOpenRef.current = false;
      return;
    }
    const ids = persistOpenState
      ? readOpenListIdsFromStorage()
      : new Set<string>();
    setOpen(
      (curr) =>
        curr ||
        ids.has(node.item.id) ||
        // a stored-open descendant implies its ancestors were open too:
        // reopening them rebuilds the tree exactly as the user left it.
        hasStoredOpenDescendant(node, ids) ||
        isAnyChildOpen(node, isOpenFunc),
    );
  }, [node, isOpenFunc, persistOpenState]);

  const childGroupKey = `parent:${node.item.id}`;
  const sortedChildren = sortListNodes(
    node.children,
    customListOrders[childGroupKey],
  );
  const childSiblingIds = sortedChildren.map((c) => c.item.id);

  return (
    <Collapsible
      open={open}
      onOpenChange={handleOpenChange}
      className={className}
    >
      {render({
        node,
        level: level + indentOffset,
        open,
        onOpenChange: handleOpenChange,
        numBookmarks: listStats?.get(node.item.id),
        groupKey,
        siblingIds,
      })}
      <CollapsibleContent>
        {sortedChildren.map((l) => (
          <ListItem
            isOpenFunc={isOpenFunc}
            key={l.item.id}
            node={l}
            render={render}
            level={level + 1}
            indentOffset={indentOffset}
            persistOpenState={persistOpenState}
            listStats={listStats}
            className={className}
            groupKey={childGroupKey}
            siblingIds={childSiblingIds}
            customListOrders={customListOrders}
          />
        ))}
      </CollapsibleContent>
    </Collapsible>
  );
}

export function CollapsibleBookmarkLists({
  render,
  initialData,
  listsData,
  className,
  isOpenFunc,
  filter,
  indentOffset = 0,
  groupPrefix = "root",
  persistOpenState = false,
}: {
  initialData?: ZBookmarkList[];
  listsData?: {
    data: ZBookmarkList[];
    root: Record<string, ZBookmarkListTreeNode>;
    allPaths: ZBookmarkList[][];
    getPathById: (id: string) => ZBookmarkList[] | undefined;
  };
  render: RenderFunc;
  isOpenFunc?: IsOpenFunc;
  className?: string;
  filter?: (node: ZBookmarkListTreeNode) => boolean;
  indentOffset?: number;
  groupPrefix?: string;
  /** Remember which lists the user unfolded across page loads. */
  persistOpenState?: boolean;
}) {
  const api = useTRPC();
  const customListOrders = useSortOrderStore((state) => state.customListOrders);
  // If listsData is provided, use it directly. Otherwise, fetch it.
  let { data: fetchedData } = useBookmarkLists(undefined, {
    initialData: initialData ? { lists: initialData } : undefined,
    enabled: !listsData, // Only fetch if listsData is not provided
  });
  const data = listsData || fetchedData;

  const { data: listStats } = useQuery(
    api.lists.stats.queryOptions(undefined, {
      placeholderData: keepPreviousData,
    }),
  );

  if (!data) {
    return <FullPageSpinner />;
  }

  const rootNodes = Object.values(data.root);
  const filteredRoots = filter ? rootNodes.filter(filter) : rootNodes;
  const sortedRoots = sortListNodes(
    filteredRoots,
    customListOrders[groupPrefix],
  );
  const rootSiblingIds = sortedRoots.map((n) => n.item.id);

  return (
    <div>
      {sortedRoots.map((node) => (
        <ListItem
          key={node.item.id}
          node={node}
          render={render}
          level={0}
          indentOffset={indentOffset}
          persistOpenState={persistOpenState}
          className={className}
          listStats={listStats?.stats}
          isOpenFunc={isOpenFunc ?? (() => false)}
          groupKey={groupPrefix}
          siblingIds={rootSiblingIds}
          customListOrders={customListOrders}
        />
      ))}
    </div>
  );
}
