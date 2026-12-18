/**
 * Build the unique report URL a Pi-Star device posts its status to.
 *
 * The report is received by the BACKEND canister's HTTP endpoint, not the
 * frontend asset canister. A POST to the frontend origin is answered by the
 * static asset gateway (SPA fallback / 200) and never reaches the backend's
 * http_request_update, so the installation would never flip Online. The URL
 * therefore targets the backend canister's raw HTTP domain, which is reachable
 * over the public internet from a device or cron job.
 *
 * The backend canister id is resolved at runtime the same way the app's actor
 * is: `CANISTER_ID_BACKEND` injected at build time, else the deployed
 * `env.json` (`backend_canister_id`). When neither is available the URL falls
 * back to the current origin so the UI never breaks.
 */

const BACKEND_CANISTER_ID: string | undefined =
  typeof process !== "undefined" && process.env
    ? process.env.CANISTER_ID_BACKEND
    : undefined;

let resolvedBackendCanisterId: string | null = null;
let envJsonRequest: Promise<string | null> | null = null;

function isUsableCanisterId(value: string | null | undefined): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value !== "undefined" &&
    value !== "null"
  );
}

/** Read `backend_canister_id` from the deployed env.json, once per page load. */
function loadEnvJsonCanisterId(): Promise<string | null> {
  if (envJsonRequest) return envJsonRequest;
  envJsonRequest = (async () => {
    if (typeof window === "undefined") return null;
    try {
      const base = import.meta.env.BASE_URL || "/";
      const url = `${base.endsWith("/") ? base : `${base}/`}env.json`;
      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) return null;
      const config = (await response.json()) as {
        backend_canister_id?: string;
      };
      return isUsableCanisterId(config.backend_canister_id)
        ? config.backend_canister_id
        : null;
    } catch {
      return null;
    }
  })();
  return envJsonRequest;
}

/** The backend canister id, or null when it cannot be resolved yet. */
export function getBackendCanisterId(): string | null {
  if (resolvedBackendCanisterId) return resolvedBackendCanisterId;
  if (isUsableCanisterId(BACKEND_CANISTER_ID)) {
    resolvedBackendCanisterId = BACKEND_CANISTER_ID;
    return resolvedBackendCanisterId;
  }
  return null;
}

/**
 * Resolve the backend canister id, awaiting env.json when the build-time value
 * is absent. Call this once on mount so `buildReportUrl` can stay synchronous.
 */
export async function resolveBackendCanisterId(): Promise<string | null> {
  const known = getBackendCanisterId();
  if (known) return known;
  const fromEnv = await loadEnvJsonCanisterId();
  if (fromEnv) resolvedBackendCanisterId = fromEnv;
  return resolvedBackendCanisterId;
}

/** The backend canister's public raw HTTP origin, e.g. https://<id>.raw.icp0.io. */
function backendReportOrigin(canisterId: string | null): string | null {
  if (!canisterId) return null;
  return `https://${canisterId}.raw.icp0.io`;
}

/**
 * Build the absolute report URL for an installation's token. Prefers the
 * backend canister's raw HTTP domain; falls back to the current origin only
 * when the backend canister id is not resolvable.
 *
 * `canisterId` is passed in so callers that resolve it asynchronously can
 * rebuild the URL when it arrives; omit it to use the cached runtime value.
 */
export function buildReportUrl(
  reportToken: string,
  canisterId: string | null = getBackendCanisterId(),
): string {
  const origin =
    backendReportOrigin(canisterId) ??
    (typeof window !== "undefined" && window.location.origin
      ? window.location.origin
      : "");
  return `${origin}/report/${reportToken}`;
}

/**
 * Build a complete, single-line crontab entry that reports status to the
 * installation's report URL every 5 minutes.
 *
 * The backend endpoint accepts GET or POST on `/report/<token>` and ignores the
 * request body, so a bare `curl -s -X POST <url>` is enough. The command embeds
 * the full absolute URL and the every-5-minutes schedule, so it can be pasted
 * straight into a crontab with no edits.
 */
export function buildReportCommand(
  reportToken: string,
  canisterId: string | null = getBackendCanisterId(),
): string {
  return `*/5 * * * * curl -s -X POST ${buildReportUrl(reportToken, canisterId)}`;
}
