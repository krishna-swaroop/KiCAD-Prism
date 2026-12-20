import {
    memo,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from "react";

import { cn } from "@/lib/utils";

export type ProjectSection =
    | "overview"
    | "history"
    | "visualizers"
    | "assets"
    | "documentation"
    | "workflows"
    | "release-studio"
    | "simulation-studio"
    | "supply";

type VisitedSectionState = {
    projectId: string | undefined;
    sections: ReadonlySet<ProjectSection>;
};

/**
 * Lazily retain sections for one project route. The active section is included
 * synchronously so a URL navigation never waits for an effect before rendering.
 */
export function useVisitedProjectSections(
    projectId: string | undefined,
    activeSection: ProjectSection,
): ReadonlySet<ProjectSection> {
    const [cache, setCache] = useState<VisitedSectionState>(() => ({
        projectId,
        sections: new Set([activeSection]),
    }));

    const visited = useMemo(() => {
        if (cache.projectId !== projectId) {
            return new Set<ProjectSection>([activeSection]);
        }
        if (cache.sections.has(activeSection)) return cache.sections;
        return new Set<ProjectSection>([...cache.sections, activeSection]);
    }, [activeSection, cache, projectId]);

    useEffect(() => {
        setCache((current) => {
            if (current.projectId !== projectId) {
                return { projectId, sections: new Set([activeSection]) };
            }
            if (current.sections.has(activeSection)) return current;
            return {
                projectId,
                sections: new Set([...current.sections, activeSection]),
            };
        });
    }, [activeSection, projectId]);

    return visited;
}

interface ProjectSectionPanelProps {
    active: boolean;
    fill?: boolean;
    className?: string;
    children: ReactNode;
}

/**
 * Retained section wrapper. Hidden panels skip re-renders while they remain
 * inactive so periodic parent updates (e.g. branch polling) do not re-render
 * every background tab; transitions into or out of `active` always render so
 * children can suspend/resume work and pick up fresh props.
 */
export const ProjectSectionPanel = memo(
    function ProjectSectionPanel({
        active,
        fill = false,
        className,
        children,
    }: ProjectSectionPanelProps) {
        return (
            <section
                hidden={!active}
                aria-hidden={!active || undefined}
                className={cn(
                    // Positioned, so a screen-reader-only label inside stays in the panel instead of stretching the page behind it.
                    "relative h-full min-h-0 min-w-0",
                    fill ? "flex flex-col overflow-hidden" : "overflow-auto p-6",
                    !active && "hidden",
                    className,
                )}
            >
                {children}
            </section>
        );
    },
    (previous, next) =>
        !previous.active
        && !next.active
        && previous.fill === next.fill
        && previous.className === next.className,
);
