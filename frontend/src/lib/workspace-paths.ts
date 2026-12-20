/**
 * Deep link to a component's full workspace.
 *
 * Kept in its own tiny module so callers like `TopSearch` do not statically
 * import `CommandPalette` (and `fuse.js`) into the initial entry bundle.
 */
export function componentWorkspacePath(componentId: string): string {
  const params = new URLSearchParams({
    section: "library-manager",
    libraryView: "catalog",
    component: componentId,
    componentTab: "overview",
  });
  return `/?${params.toString()}`;
}
