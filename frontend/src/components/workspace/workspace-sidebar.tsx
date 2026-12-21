import { Blocks, Boxes, Folder, PanelLeftClose, PanelLeftOpen } from "lucide-react";

import { SupplyNavIcon } from "@/features/supply/supply-nav-icon";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

import { WorkspaceSection } from "./workspace-types";

interface WorkspaceSidebarProps {
  section: WorkspaceSection;
  isCollapsed: boolean;
  onToggle: () => void;
  onSectionChange: (section: WorkspaceSection) => void;
  /** Whether the signed-in role may open Supply. The entry is hidden otherwise. */
  canOpenSupply?: boolean;
  /** Whether this deployment runs System Builder. The entry is hidden otherwise. */
  canOpenSystems?: boolean;
}

export function WorkspaceSidebar({
  section,
  isCollapsed,
  onToggle,
  onSectionChange,
  canOpenSupply = false,
  canOpenSystems = false,
}: WorkspaceSidebarProps) {
  return (
    <aside
      className={cn(
        "flex shrink-0 flex-col border-r bg-card transition-all duration-200",
        isCollapsed ? "w-16" : "w-64"
      )}
    >
      <div className="flex h-14 items-center justify-between border-b px-3">
        {!isCollapsed && <p className="text-sm font-semibold">Workspace</p>}
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onToggle}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </Button>
      </div>

      <div className="flex-1 space-y-2 p-2">
        <Button
          variant={section === "projects" ? "secondary" : "ghost"}
          className={cn("w-full justify-start gap-2", isCollapsed && "justify-center px-2")}
          onClick={() => onSectionChange("projects")}
          aria-label="Projects"
        >
          <Folder className="h-4 w-4" />
          {!isCollapsed && <span>Projects</span>}
        </Button>

        <Button
          variant={section === "library-manager" ? "secondary" : "ghost"}
          className={cn("w-full justify-start gap-2", isCollapsed && "justify-center px-2")}
          onClick={() => onSectionChange("library-manager")}
          aria-label="Library Manager"
        >
          <Blocks className="h-4 w-4" />
          {!isCollapsed && <span>Library Manager</span>}
        </Button>

        {canOpenSystems ? (
          <Button
            variant={section === "systems" ? "secondary" : "ghost"}
            className={cn("w-full justify-start gap-2", isCollapsed && "justify-center px-2")}
            onClick={() => onSectionChange("systems")}
            aria-label="Systems"
          >
            <Boxes className="h-4 w-4" />
            {!isCollapsed && <span>Systems</span>}
          </Button>
        ) : null}

        {canOpenSupply ? (
          <Button
            variant={section === "supply" ? "secondary" : "ghost"}
            className={cn("w-full justify-start gap-2", isCollapsed && "justify-center px-2")}
            onClick={() => onSectionChange("supply")}
            aria-label="Supply"
          >
            <SupplyNavIcon className="h-4 w-4" />
            {!isCollapsed && <span>Supply</span>}
          </Button>
        ) : null}
      </div>
    </aside>
  );
}
