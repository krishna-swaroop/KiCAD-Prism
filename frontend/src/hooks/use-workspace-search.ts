import { useMemo } from "react";
import Fuse from "fuse.js";

import { folderPath } from "@/lib/folder-path";
import { FolderTreeItem, Project } from "@/types/project";

export type SearchProject = Project & {
  folder_path: string;
};

interface WorkspaceSearchResult {
  isSearching: boolean;
  searchResults: SearchProject[];
}

export function useWorkspaceSearch(
  projects: Project[],
  folderById: Map<string, FolderTreeItem>,
  searchQuery: string
): WorkspaceSearchResult {
  const searchProjects = useMemo<SearchProject[]>(() => {
    return projects.map((project) => ({
      ...project,
      folder_path: folderPath(project.folder_id, folderById),
    }));
  }, [projects, folderById]);

  const searchEngine = useMemo(() => {
    return new Fuse(searchProjects, {
      keys: [
        { name: "name", weight: 2 },
        { name: "display_name", weight: 2 },
        { name: "description", weight: 1.5 },
        { name: "parent_repo", weight: 1 },
        { name: "sub_path", weight: 1 },
        { name: "folder_path", weight: 0.75 },
        { name: "last_modified", weight: 0.5 },
      ],
      threshold: 0.35,
      includeScore: true,
      ignoreLocation: true,
    });
  }, [searchProjects]);

  const isSearching = searchQuery.trim().length > 0;

  const searchResults = useMemo(() => {
    if (!isSearching) {
      return [] as SearchProject[];
    }
    return searchEngine.search(searchQuery.trim()).map((result) => result.item);
  }, [isSearching, searchEngine, searchQuery]);

  return {
    isSearching,
    searchResults,
  };
}
