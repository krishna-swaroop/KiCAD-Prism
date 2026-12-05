import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    listConnectors: vi.fn(),
    getOAuthCallbackUrl: vi.fn(),
}));

vi.mock("@/lib/trackers-client", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@/lib/trackers-client")>()),
    listConnectors: mocks.listConnectors,
    getOAuthCallbackUrl: mocks.getOAuthCallbackUrl,
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/features/tracker-integration/connector-settings", () => ({
    ConnectorSettings: ({ provider, connectorId }: { provider?: string; connectorId?: string | null }) => (
        <div>Issue host editor for {provider} ({connectorId ?? "new"})</div>
    ),
}));

import { CodeHostsSettings } from "./code-hosts-settings";

const CALLBACK = "https://prism.example/api/trackers/oauth/callback";
const base = { bot: { id: null, login: null }, credentialConfigured: false, paused: false, baseUrl: "" };

beforeEach(() => {
    mocks.getOAuthCallbackUrl.mockResolvedValue(CALLBACK);
    mocks.listConnectors.mockResolvedValue([
        {
            ...base, id: "cn_gh", provider: "github", instanceKind: "github.com", displayName: "GitHub", host: "github.com",
            credentialConfigured: true, status: "ready", writesEnabled: true, capabilities: { issues: true, accountLinking: false },
        },
        // No bot token yet: this GitLab only links accounts.
        {
            ...base, id: "cn_gl", provider: "gitlab", instanceKind: "self-hosted", displayName: "Acme GitLab",
            host: "gitlab.acme.io", status: "linking-only", capabilities: { issues: true, accountLinking: true },
        },
        // Confirmed Forgejo instance with bot token + OAuth linking.
        {
            ...base, id: "cn_fj", provider: "gitea", instanceKind: "forgejo", displayName: "Hardware Forgejo",
            host: "git.hw.example", credentialConfigured: true, oauthClientConfigured: true,
            status: "ready", writesEnabled: true, capabilities: { issues: true, accountLinking: true },
        },
    ]);
});

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

it("summarises what each host does and whether it is ready", async () => {
    render(<CodeHostsSettings />);
    expect(await screen.findByText("Issues")).toBeTruthy();
    expect(screen.getByText("Accounts")).toBeTruthy();
    expect(screen.getByText("Issues · Accounts")).toBeTruthy();
    expect(screen.getAllByText("Ready")).toHaveLength(3);
});

it("opens Gitea / Forgejo in the same connector editor as GitHub and GitLab", async () => {
    render(<CodeHostsSettings />);
    fireEvent.click(await screen.findByRole("button", { name: /Add code host/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Gitea \/ Forgejo/ }));
    expect(screen.getByText("Issue host editor for gitea (new)")).toBeTruthy();
});

it("opens GitLab in the same editor as GitHub", async () => {
    render(<CodeHostsSettings />);
    fireEvent.click(await screen.findByRole("button", { name: /Add code host/ }));
    fireEvent.click(screen.getByRole("button", { name: /^GitLab/ }));
    expect(screen.getByText("Issue host editor for gitlab (new)")).toBeTruthy();
});

it("uses the connector editor when opening an existing GitHub or Forgejo host", async () => {
    render(<CodeHostsSettings />);
    fireEvent.click(await screen.findByRole("button", { name: /^GitHub github\.com/ }));
    expect(screen.getByText("Issue host editor for github (cn_gh)")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /All code hosts/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Hardware Forgejo/ }));
    expect(screen.getByText("Issue host editor for gitea (cn_fj)")).toBeTruthy();
});
