import type { FolderTreeItem } from "@/types/project";

/** The folder's place in the workspace, as "Parent / Child". */
export function folderPath(folderId: string | null | undefined, folderById: Map<string, FolderTreeItem>): string {
  const names: string[] = [];
  let currentId = folderId;
  // The bound stops a parent cycle.
  for (let depth = 0; currentId && depth < 64; depth += 1) {
    const folder = folderById.get(currentId);
    if (!folder) break;
    names.unshift(folder.name);
    currentId = folder.parent_id;
  }
  return names.length > 0 ? names.join(" / ") : "Workspace Root";
}
