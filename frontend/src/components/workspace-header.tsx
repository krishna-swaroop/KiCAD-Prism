import { Search } from 'lucide-react';

import prismLogoMark from '@/assets/branding/kicad-prism/kicad-prism-icon.svg';
import { RoleAuthorityPopover } from '@/components/role-authority-popover';
import { TopSearch } from '@/components/top-search';
import { Button } from '@/components/ui/button';
import { HelpMenu } from '@/features/bug-report/help-menu';
import { roleLabel } from '@/lib/roles';
import { IS_APPLE_PLATFORM } from '@/lib/shortcuts';
import type { User } from '@/types/auth';

/** The account every visitor shares when sign-in is off. */
const GUEST_EMAIL = 'guest@local';

/** The workspace's top bar: search, the command palette, help and the signed-in user. */
export function WorkspaceHeader({
    user,
    searchQuery,
    onSearchQueryChange,
    onOpenPalette,
    onLogout,
}: {
    user: User;
    searchQuery: string;
    onSearchQueryChange: (query: string) => void;
    onOpenPalette: () => void;
    onLogout: () => void;
}) {
    return (
        <header className="border-b sticky top-0 bg-background/95 backdrop-blur z-10">
            <div className="grid h-16 grid-cols-[auto_1fr_auto] items-center gap-4 px-3 md:px-4">
                <div className="flex items-center gap-2 text-primary">
                    <img src={prismLogoMark} alt="KiCAD Prism Logo" className="h-7 w-7 object-contain" />
                    <span className="text-xl font-bold tracking-tight text-foreground">KiCAD Prism</span>
                </div>

                <div className="flex justify-center">
                    <TopSearch value={searchQuery} onChange={onSearchQueryChange} role={user.role} />
                </div>

                <div className="flex items-center gap-4">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onOpenPalette}
                        aria-label="Open command palette"
                        className="hidden gap-1.5 text-muted-foreground lg:inline-flex"
                    >
                        {/* The label already carries ⌘ on Apple platforms, so the
                            Command icon that used to sit here rendered the glyph twice.
                            A search icon says what the button does; the shortcut says
                            how to skip it. */}
                        <Search className="h-3.5 w-3.5" />
                        {IS_APPLE_PLATFORM ? '⌘K' : 'Ctrl K'}
                    </Button>
                    <HelpMenu />
                    {user.email !== GUEST_EMAIL && (
                        <>
                            <span className="text-sm text-muted-foreground">
                                Welcome, {user.name} (<RoleAuthorityPopover role={user.role} />)
                            </span>
                            <Button variant="ghost" size="sm" onClick={onLogout}>Logout</Button>
                        </>
                    )}
                    {user.email === GUEST_EMAIL && (
                        <span className="text-sm text-muted-foreground">{roleLabel(user.role)} · sign-in off</span>
                    )}
                </div>
            </div>
        </header>
    );
}
