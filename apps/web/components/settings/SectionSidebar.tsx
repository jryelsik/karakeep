import SidebarContainer from "@/components/shared/sidebar/SidebarContainer";
import SidebarItem from "@/components/shared/sidebar/SidebarItem";
import SidebarVersion from "@/components/shared/sidebar/SidebarVersion";
import { getServerTranslation } from "@/lib/i18n/server";
import { ArrowLeft } from "lucide-react";

import serverConfig from "@karakeep/shared/config";

import type { SectionNavGroup } from "./SectionNav";

/** The desktop sidebar of settings and admin: back-to-app, then the groups. */
export default async function SectionSidebar({
  groups,
}: {
  groups: SectionNavGroup[];
}) {
  const { t } = await getServerTranslation();

  return (
    <SidebarContainer className="gap-4 overflow-y-auto">
      <ul className="w-full text-sm">
        <SidebarItem
          logo={<ArrowLeft className="size-4" />}
          name={t("settings.back_to_app")}
          path="/dashboard/favourites"
        />
      </ul>
      {groups.map((group, index) => (
        <div key={group.label ?? index} className="w-full space-y-1">
          {group.label && (
            <h2 className="px-3 text-xs font-medium text-muted-foreground">
              {group.label}
            </h2>
          )}
          <ul className="space-y-0.5 text-sm">
            {group.items.map((item) => (
              <SidebarItem
                key={item.path}
                logo={item.icon}
                name={item.name}
                path={item.path}
                matchSubPaths
              />
            ))}
          </ul>
        </div>
      ))}
      <SidebarVersion
        serverVersion={serverConfig.serverVersion}
        changeLogVersion={serverConfig.changelogVersion}
      />
    </SidebarContainer>
  );
}
