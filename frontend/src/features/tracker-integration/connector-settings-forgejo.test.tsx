import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    createConnector: vi.fn(),
    getConnector: vi.fn(),
    updateConnector: vi.fn(),
    testConnector: vi.fn(),
}));

vi.mock("@/lib/trackers-client", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@/lib/trackers-client")>()),
    createConnector: mocks.createConnector,
    getConnector: mocks.getConnector,
    updateConnector: mocks.updateConnector,
    testConnector: mocks.testConnector,
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { ConnectorSettings } from "./connector-settings";

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

const forgejoCreated = {
    id: "cn_fj",
    provider: "gitea",
    instanceKind: "forgejo",
    displayName: "Hardware Forgejo",
    baseUrl: "https://git.hw.example",
    host: "git.hw.example",
    bot: { id: null, login: null },
    credentialConfigured: true,
    webhookConfigured: false,
    webhookUrl: "https://prism.example/api/trackers/webhooks/forgejo/cn_fj",
    oauthClientConfigured: false,
    status: "needs-test" as const,
    paused: false,
    pausedReason: null,
    capabilities: { issues: true, accountLinking: false },
};

it("creates a confirmed Forgejo connection with bot token and offers Codeberg shortcut", async () => {
    mocks.createConnector.mockResolvedValue(forgejoCreated);
    render(
        <ConnectorSettings
            connectorId={null}
            provider="gitea"
            isAdmin
            oauthCallbackUrl="https://prism.example/api/trackers/oauth/callback"
        />,
    );
    expect(screen.getByText("New Forgejo connection")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Codeberg" }));
    expect((screen.getByLabelText("Server address") as HTMLInputElement).value).toBe("https://codeberg.org");

    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Hardware Forgejo" } });
    fireEvent.change(screen.getByLabelText("Server address"), { target: { value: "https://git.hw.example" } });
    fireEvent.change(screen.getByLabelText("Access token"), { target: { value: "fj-bot-token" } });
    fireEvent.click(screen.getByRole("button", { name: "Create connection" }));

    await waitFor(() =>
        expect(mocks.createConnector).toHaveBeenCalledWith({
            provider: "gitea",
            instanceKind: "forgejo",
            displayName: "Hardware Forgejo",
            baseUrl: "https://git.hw.example",
            credentials: { accessToken: "fj-bot-token" },
        }),
    );
});

it("hides bot token and webhook fields for account-linking-only Gitea and upgrades cleanly to Forgejo", async () => {
    const legacy = {
        ...forgejoCreated,
        instanceKind: "self-hosted",
        credentialConfigured: false,
        oauthClientConfigured: true,
        status: "linking-only" as const,
        capabilities: { issues: false, accountLinking: true },
    };
    mocks.getConnector.mockResolvedValue(legacy);
    mocks.updateConnector.mockResolvedValue({
        ...forgejoCreated,
        oauthClientConfigured: true,
        capabilities: { issues: true, accountLinking: true },
    });

    render(
        <ConnectorSettings
            connectorId="cn_fj"
            provider="gitea"
            isAdmin
            oauthCallbackUrl="https://prism.example/api/trackers/oauth/callback"
        />,
    );
    expect(await screen.findByLabelText("Client ID")).toBeTruthy();
    expect(screen.queryByLabelText("Access token")).toBeNull();
    expect(screen.queryByLabelText("Webhook secret")).toBeNull();

    // Admin confirms this server is Forgejo and supplies a bot token without changing connector ID.
    fireEvent.click(screen.getByLabelText("Instance"));
    fireEvent.click(await screen.findByRole("option", { name: /Forgejo \(issues/ }));
    expect(screen.getByLabelText("Access token")).toBeTruthy();
    expect(screen.getByLabelText("Webhook secret")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Access token"), { target: { value: "fj-bot-token" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() =>
        expect(mocks.updateConnector).toHaveBeenCalledWith("cn_fj", {
            displayName: "Hardware Forgejo",
            baseUrl: "https://git.hw.example",
            instanceKind: "forgejo",
            credentials: { accessToken: "fj-bot-token" },
        }),
    );
});

it("tests a Forgejo connection and shows the publishing bot identity", async () => {
    mocks.getConnector.mockResolvedValue(forgejoCreated);
    mocks.testConnector.mockResolvedValue({
        ...forgejoCreated,
        status: "ready",
        writesEnabled: true,
        bot: { id: "900", login: "prism-bot" },
        test: { ok: true, writesEnabled: false, permissions: { issues: "unknown" } },
    });

    render(<ConnectorSettings connectorId="cn_fj" provider="gitea" isAdmin />);
    fireEvent.click(await screen.findByRole("button", { name: "Test connection" }));

    await waitFor(() => expect(screen.getByTestId("connector-test-result").textContent).toContain("prism-bot"));
    expect(screen.getByTestId("connector-test-result").textContent).toContain("checked on the project repository");
    expect(screen.getByText("Events: Issues, Issue Labeled, Issue Assigned, Issue Comment")).toBeTruthy();
});
