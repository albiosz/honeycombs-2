import { supabase } from "@/lib/supabase/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Outlet } from "react-router";

type AuthBootstrapStatus = "pending" | "ready" | "error";

export function AppWrapper({ queryClient }: { queryClient: QueryClient }) {
  const [authBootstrapStatus, setAuthBootstrapStatus] =
    useState<AuthBootstrapStatus>("pending");
  const [authBootstrapError, setAuthBootstrapError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function ensureAnonymousSession() {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) {
        console.error("Supabase session bootstrap failed during getSession", {
          message: sessionError.message,
          name: sessionError.name,
          status: sessionError.status,
        });

        if (isMounted) {
          setAuthBootstrapError(sessionError.message);
          setAuthBootstrapStatus("error");
        }

        return;
      }

      if (session) {
        if (isMounted) {
          setAuthBootstrapStatus("ready");
        }

        return;
      }

      const { error: signInError } = await supabase.auth.signInAnonymously();

      if (signInError) {
        console.error("Supabase anonymous sign-in failed", {
          message: signInError.message,
          name: signInError.name,
          status: signInError.status,
          code: "code" in signInError ? signInError.code : undefined,
        });
      }

      if (isMounted) {
        setAuthBootstrapError(signInError?.message ?? "");
        setAuthBootstrapStatus(signInError ? "error" : "ready");
      }
    }

    void ensureAnonymousSession();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {authBootstrapStatus === "ready" ? (
        <Outlet />
      ) : authBootstrapStatus === "error" ? (
        <main className="flex min-h-screen items-center justify-center px-6">
          <div className="bg-card text-card-foreground w-full max-w-md rounded-2xl border p-6 text-center shadow-sm">
            <h1 className="text-xl font-semibold">Supabase session failed</h1>
            <p className="text-muted-foreground mt-3 text-sm leading-6">
              The app could not create an anonymous session. Please verify that
              anonymous sign-ins are enabled in your Supabase project and try
              again.
            </p>
            {authBootstrapError ? (
              <div className="bg-muted mt-4 rounded-xl p-4 text-left">
                <p className="text-xs font-semibold uppercase tracking-[0.2em]">
                  Supabase error
                </p>
                <p className="mt-2 text-sm break-words">{authBootstrapError}</p>
              </div>
            ) : null}
            <div className="text-muted-foreground mt-4 text-left text-sm leading-6">
              <p>Most common causes:</p>
              <p>1. Anonymous sign-ins are not fully enabled.</p>
              <p>2. CAPTCHA protection is enabled, but no captcha token is being sent.</p>
              <p>3. The local dev server needs a restart after env changes.</p>
            </div>
          </div>
        </main>
      ) : (
        <main className="flex min-h-screen items-center justify-center px-6">
          <div className="text-center">
            <p className="text-muted-foreground text-sm uppercase tracking-[0.3em]">
              Honeycombs Companion
            </p>
            <h1 className="mt-3 text-2xl font-semibold">
              Preparing secure player session
            </h1>
          </div>
        </main>
      )}
    </QueryClientProvider>
  );
}
