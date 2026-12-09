import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { TeamAuthProvider, useTeamAuth } from "../lib/team-auth";
import { LanguageProvider, type Lang } from "../lib/l10n";
import { supabase } from "../integrations/supabase/client";
import { capFontScale, initNative, registerPush } from "../lib/native";
import { LaunchScreen, useLaunchGate } from "../components/team/launch-screen";
import { WorkspaceProvider } from "../team/workspace";
import { Toaster } from "sonner";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content" },
      { title: "Sunrich Team" },
      { name: "description", content: "One Sunrich Team app for sales, office, plant, delivery and gate staff." },
      { name: "author", content: "Sunrich" },
      { name: "theme-color", content: "#0D3278" },
      { property: "og:title", content: "Sunrich Team" },
      { property: "og:description", content: "One Sunrich Team app for sales, office, plant, delivery and gate staff." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap",
      },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body className="bg-background text-foreground antialiased">
        {children}
        <Scripts />
      </body>
    </html>
  );
}

/** Bridges the signed-in staff member's language into the translation provider. */
function TeamLocale({ children }: { children: ReactNode }) {
  const { staff } = useTeamAuth();
  return (
    <LanguageProvider
      initialLang={staff?.lang ?? null}
      onPersist={(lang: Lang) => {
        if (!staff) return;
        // PostgREST builders only execute when awaited/then'd — never fire-and-forget.
        void supabase
          .rpc("update_my_profile", { p_full_name: staff.fullName, p_language: lang })
          .then(({ error }) => {
            if (error) console.warn("[lang] persist failed", error.message);
          });
      }}
    >
      {children}
    </LanguageProvider>
  );
}

/** Android app wiring: back button, deep links, splash, channels and push registration. */
function NativeBridge() {
  const router = useRouter();
  const { staff } = useTeamAuth();
  useEffect(() => {
    capFontScale();
    if ('serviceWorker' in navigator) void navigator.serviceWorker.register('/delivery-offline.js').then(async()=>{await navigator.serviceWorker.ready;const cache=await caches.open('sunrich-delivery-shell-v1');const shell=await fetch(window.location.href);if(shell.ok)await cache.put('/__delivery_shell',shell);await Promise.all(performance.getEntriesByType('resource').map(async entry=>{const url=new URL(entry.name,location.href);if(url.origin!==location.origin||url.pathname.startsWith('/_serverFn')||url.pathname.startsWith('/api/'))return;try{const response=await fetch(url.href);if(response.ok)await cache.put(url.href,response);}catch{}}));}).catch(()=>{});
    void document.fonts?.ready.then(() => capFontScale());
    void initNative((path) => void router.navigate({ to: path }));
  }, [router]);
  useEffect(() => {
    if (staff) void registerPush(staff.lang);
  }, [staff]);
  return null;
}

/** Customer-style launch overlay while the staff session is restored (not on the public login page). */
function LaunchOverlay() {
  const { ready } = useTeamAuth();
  const show = useLaunchGate(ready);
  const path = useRouterState({ select: (st) => st.location.pathname });
  if (!show || path.startsWith("/login")) return null;
  return <LaunchScreen />;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <TeamAuthProvider>
        <TeamLocale>
          <NativeBridge />
          <LaunchOverlay />
          {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
          <WorkspaceProvider><Outlet /></WorkspaceProvider>
          <Toaster position="top-center" richColors closeButton />
        </TeamLocale>
      </TeamAuthProvider>
    </QueryClientProvider>
  );
}
