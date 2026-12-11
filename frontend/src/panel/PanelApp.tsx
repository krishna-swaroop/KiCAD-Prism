import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

import { LogTerminal } from "@/panel/components/LogTerminal";
import {
  installBridge,
  uninstallBridge,
  waitForSession,
  getSourceInfo,
  triggerRemoteLogin,
  setLogCallback,
  hasSession,
} from "@/panel/lib/kicad-bridge";
import {
  DEFAULT_PANEL_LAYOUT,
  DEFAULT_PANEL_LAYOUT_DOC,
  getCategories,
  getPanelLayout,
  isAuthError,
  setApiToken,
} from "@/panel/lib/panel-api";
import type {
  PanelCategory,
  PanelCategoryKind,
  PanelComponent,
  PanelLayout,
  PanelLayoutDocument,
  PanelPreset,
} from "@/panel/lib/panel-api";
import { appendPanelLog, emptyPanelLog } from "@/panel/lib/panel-log";
import {
  emptyCategoryBrowse,
  emptyFinderView,
  type CategoryBrowseState,
} from "@/panel/lib/view-state";

import { PanelLoginScreen } from "@/panel/screens/PanelLoginScreen";
import { SymbolFinderScreen } from "@/panel/screens/SymbolFinderScreen";
import { KindListScreen } from "@/panel/screens/KindListScreen";
import { CategoryListScreen } from "@/panel/screens/CategoryListScreen";
import { PartDetailScreen } from "@/panel/screens/PartDetailScreen";

type DetailReturnTarget =
  | { kind: "finder" }
  | {
      kind: "category";
      name: string;
      filterKind: string;
      kinds: PanelCategoryKind[];
      total: number;
    };

type CategoryScreen = {
  kind: "category";
  name: string;
  filterKind: string;
  kinds: PanelCategoryKind[];
  total: number;
};

type Screen =
  | { kind: "checking" }
  | { kind: "login" }
  | { kind: "finder" }
  | {
      kind: "kinds";
      category: string;
      kinds: PanelCategoryKind[];
      total: number;
    }
  | CategoryScreen
  | {
      kind: "detail";
      componentId: string;
      prefetched: PanelComponent | null;
      returnTo: DetailReturnTarget;
    };

/** The component to open once signed in: the one whose part page in Prism was just closed (``?component=``). */
function componentInAddress(): string | null {
  return new URL(window.location.href).searchParams.get("component");
}

/** Drops ``?component=`` once it has been opened, so a reload starts at the finder. */
function forgetComponentInAddress(): void {
  const url = new URL(window.location.href);
  if (!url.searchParams.has("component")) return;
  url.searchParams.delete("component");
  window.history.replaceState(window.history.state, "", url);
}

export function PanelApp() {
  const [componentToOpen] = useState(componentInAddress);
  // Taken by the first successful sign-in check only: a later one (KiCad handing over a token) leaves the screen alone.
  const componentOpened = useRef(false);
  const [screen, setScreen] = useState<Screen>({ kind: "checking" });
  const [finderView, setFinderView] = useState(emptyFinderView);
  const [categoryView, setCategoryView] = useState<CategoryBrowseState>(
    () => emptyCategoryBrowse(""),
  );
  const [layoutDoc, setLayoutDoc] = useState<PanelLayoutDocument>(
    DEFAULT_PANEL_LAYOUT_DOC,
  );
  const [presetName, setPresetName] = useState<string>(() => {
    try {
      return localStorage.getItem("prism.remoteSymbol.preset") ?? "";
    } catch {
      return "";
    }
  });
  const activePreset: PanelPreset | undefined =
    layoutDoc.presets.find((preset) => preset.name === presetName) ??
    layoutDoc.presets.find((preset) => preset.name === layoutDoc.active) ??
    layoutDoc.presets[0];
  const layout: PanelLayout = activePreset?.layout ?? DEFAULT_PANEL_LAYOUT;
  const [log, setLog] = useState(emptyPanelLog);
  const [sessionReady, setSessionReady] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const appendLog = useCallback((msg: string) => {
    const stamp = new Date().toLocaleTimeString();
    setLog((prev) => appendPanelLog(prev, `[${stamp}] ${msg}`));
  }, []);

  const clearLog = useCallback(() => setLog(emptyPanelLog()), []);

  const testAuthAndRoute = useCallback(async (signal?: AbortSignal) => {
    try {
      // This succeeds if we have a valid cookie session or valid token.
      await getCategories(signal);
      if (signal?.aborted) return;
      getPanelLayout(signal)
        .then((next) => {
          if (signal?.aborted) return;
          setLayoutDoc(next);
          setPresetName((current) => current || next.active);
        })
        .catch(() => undefined);
      appendLog("Session authenticated — entering finder.");
      const opened = componentOpened.current ? null : componentToOpen;
      componentOpened.current = true;
      forgetComponentInAddress();
      setScreen((current) => {
        if (opened) return { kind: "detail", componentId: opened, prefetched: null, returnTo: { kind: "finder" } };
        return current.kind === "login" || current.kind === "checking" ? { kind: "finder" } : current;
      });
    } catch (err) {
      if (signal?.aborted) return;
      if (isAuthError(err)) {
        appendLog("Session not authenticated.");
        setScreen({ kind: "login" });
      } else {
        // API reachable but failed (e.g. network error, empty results). We still enter the app.
        appendLog(`API reachable — entering finder. (${(err as Error).message})`);
        setScreen({ kind: "finder" });
      }
    }
  }, [appendLog, componentToOpen]);

  // ─── Initialize bridge ──────────────────────────────────────────

  useEffect(() => {
    setLogCallback(appendLog);
    installBridge();
    const sessionWait = new AbortController();

    (async () => {
      try {
        // 1. Start waiting for KiCad session in background
        waitForSession({ signal: sessionWait.signal }).then(async () => {
          if (sessionWait.signal.aborted) return;
          setSessionReady(true);
          appendLog("KiCad session ready.");
          try {
            const sourceInfo = await getSourceInfo();
            if (sessionWait.signal.aborted) return;
            const params = (sourceInfo.parameters || {}) as Record<string, unknown>;
            if (params.token) {
              setApiToken(params.token as string);
              appendLog("Extracted token from KiCad session.");
              // We got a new token, try routing again just in case we were stuck on login
              void testAuthAndRoute(sessionWait.signal);
            }
            if (params.auth_type === "oauth2" && !params.authenticated) {
              appendLog("KiCad reports authentication required.");
              // Only override to login if currently in finder (could wait for search failure)
            }
          } catch (e) {
            if (sessionWait.signal.aborted) return;
            appendLog(`Source info error: ${(e as Error).message}`);
          }
        }).catch((err) => {
          if (sessionWait.signal.aborted || (err as Error).name === "AbortError") return;
          appendLog(`KiCad init error: ${(err as Error).message}`);
        });

        // 2. Immediately check if we have a valid cookie session via the API
        await testAuthAndRoute(sessionWait.signal);
      } catch (err) {
        if (sessionWait.signal.aborted) return;
        appendLog(`Init error: ${(err as Error).message}`);
      }
    })();

    return () => {
      sessionWait.abort();
      uninstallBridge();
    };
  }, [appendLog, testAuthAndRoute]);

  // ─── Login handler ──────────────────────────────────────────────

  const handleLogin = useCallback(async () => {
    if (!hasSession()) {
      setLoginError("KiCad session not ready yet.");
      return;
    }
    setLoginLoading(true);
    setLoginError(null);
    try {
      const response = await triggerRemoteLogin();
      const params = (response.parameters || {}) as Record<string, unknown>;

      if (params.token) {
        setApiToken(params.token as string);
        appendLog("Extracted token from KiCad session after login.");
      }

      if (params.started) {
        appendLog("Login flow started in system browser.");
        setLoginError(null);
        // KiCad will reload the panel after auth completes
      } else if (params.authenticated) {
        appendLog("Already authenticated.");
        setScreen({ kind: "finder" });
      } else {
        appendLog(`Login response: ${JSON.stringify(params)}`);
      }
    } catch (err) {
      const msg = (err as Error).message;
      appendLog(`Login failed: ${msg}`);
      setLoginError(msg);
    } finally {
      setLoginLoading(false);
    }
  }, [appendLog]);

  // ─── Navigation helpers ─────────────────────────────────────────

  const goToFinder = useCallback(() => setScreen({ kind: "finder" }), []);
  const goToLogin = useCallback(() => setScreen({ kind: "login" }), []);
  const selectPreset = useCallback((name: string) => {
    setPresetName(name);
    try {
      localStorage.setItem("prism.remoteSymbol.preset", name);
    } catch {
      // A webview may refuse storage; the in-memory choice still applies.
    }
  }, []);

  const goToCategory = useCallback(
    (cat: PanelCategory) => {
      const kinds = cat.kinds ?? [];
      if (layout.levels.kind.mode === "browse" && kinds.length > 0) {
        setScreen({
          kind: "kinds",
          category: cat.name,
          kinds,
          total: cat.count,
        });
        return;
      }
      setCategoryView((prev) =>
        prev.name === cat.name && !prev.kind ? prev : emptyCategoryBrowse(cat.name, cat.count),
      );
      setScreen({
        kind: "category",
        name: cat.name,
        filterKind: "",
        kinds,
        total: cat.count,
      });
    },
    [layout.levels.kind.mode],
  );

  const goToKind = useCallback(
    (kind: string) => {
      if (screen.kind !== "kinds") return;
      const total = kind
        ? screen.kinds.find((item) => item.name === kind)?.count ?? screen.total
        : screen.total;
      setCategoryView(emptyCategoryBrowse(screen.category, total, { kind }));
      setScreen({
        kind: "category",
        name: screen.category,
        filterKind: kind,
        kinds: screen.kinds,
        total: screen.total,
      });
    },
    [screen],
  );

  const goBackFromCategory = useCallback(() => {
    setScreen((current) => {
      if (current.kind !== "category") return current;
      if (
        layout.levels.kind.mode === "browse" &&
        current.filterKind &&
        current.kinds.length > 0
      ) {
        return {
          kind: "kinds",
          category: current.name,
          kinds: current.kinds,
          total: current.total,
        };
      }
      return { kind: "finder" };
    });
  }, [layout.levels.kind.mode]);

  const goToDetailFromFinder = useCallback((comp: PanelComponent) => {
    setScreen({
      kind: "detail",
      componentId: comp.id,
      prefetched: comp,
      returnTo: { kind: "finder" },
    });
  }, []);

  const goToDetailFromCategory = useCallback(
    (comp: PanelComponent) => {
      if (screen.kind !== "category") return;
      setScreen({
        kind: "detail",
        componentId: comp.id,
        prefetched: comp,
        returnTo: {
          kind: "category",
          name: screen.name,
          filterKind: screen.filterKind,
          kinds: screen.kinds,
          total: screen.total,
        },
      });
    },
    [screen]
  );

  const goBackFromDetail = useCallback(() => {
    setScreen((current) => {
      if (current.kind !== "detail") return current;
      const { returnTo } = current;
      if (returnTo.kind === "category") {
        return {
          kind: "category",
          name: returnTo.name,
          filterKind: returnTo.filterKind,
          kinds: returnTo.kinds,
          total: returnTo.total,
        };
      }
      return { kind: "finder" };
    });
  }, []);

  // ─── Render ─────────────────────────────────────────────────────

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[460px] flex-col">
      {/* Main content area */}
      <main className="flex flex-1 flex-col px-3 py-3">
        {screen.kind === "checking" && (
          <div
            role="status"
            aria-label="Checking session"
            className="flex min-h-[calc(100vh-3rem)] items-center justify-center"
          >
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        )}

        {screen.kind === "login" && (
          <PanelLoginScreen
            onLogin={handleLogin}
            isLoading={loginLoading}
            error={loginError}
            sessionReady={sessionReady}
          />
        )}

        {screen.kind === "finder" && (
          <SymbolFinderScreen
            viewState={finderView}
            onViewStateChange={setFinderView}
            onSelectCategory={goToCategory}
            onSelectComponent={goToDetailFromFinder}
            onAuthRequired={goToLogin}
            appendLog={appendLog}
            presets={layoutDoc.presets}
            presetName={activePreset?.name ?? ""}
            onSelectPreset={selectPreset}
          />
        )}

        {screen.kind === "kinds" && (
          <KindListScreen
            category={screen.category}
            label={layout.levels.kind.label}
            kinds={screen.kinds}
            total={screen.total}
            showCounts={layout.levels.kind.show_counts !== false}
            sort={layout.levels.kind.sort ?? "count"}
            onBack={goToFinder}
            onSelectKind={goToKind}
          />
        )}

        {screen.kind === "category" && (
          <CategoryListScreen
            category={screen.name}
            kinds={screen.kinds}
            layout={layout}
            viewState={categoryView}
            onViewStateChange={setCategoryView}
            onBack={goBackFromCategory}
            onSelectComponent={goToDetailFromCategory}
            onAuthRequired={goToLogin}
            appendLog={appendLog}
          />
        )}

        {screen.kind === "detail" && (
          <PartDetailScreen
            key={screen.componentId}
            componentId={screen.componentId}
            prefetched={screen.prefetched}
            onBack={goBackFromDetail}
            onAuthRequired={goToLogin}
            appendLog={appendLog}
          />
        )}
      </main>

      {/* Log terminal — always at bottom */}
      <div className="px-3 pb-3">
        <LogTerminal entries={log.entries} dropped={log.dropped} onClear={clearLog} />
      </div>
    </div>
  );
}
