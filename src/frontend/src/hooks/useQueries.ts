import {
  type InstallationReport,
  type InstallationView,
  createActor,
} from "@/backend";
import { useActor, useInternetIdentity } from "@caffeineai/core-infrastructure";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export const installationsKey = ["installations"] as const;
export const staleThresholdKey = ["stale-threshold"] as const;
export const isOwnerKey = ["is-caller-owner"] as const;
export const installationReportKey = (id: bigint) =>
  ["installation-report", id.toString()] as const;

// A read refresh, not device polling: devices push their own reports, and this
// interval only re-reads the list so a newly received report appears without a
// manual reload.
const LIST_REFRESH_MS = 20_000;

/** The signed-in principal, or undefined when signed out. */
export function usePrincipal(): string | undefined {
  const { identity } = useInternetIdentity();
  if (!identity) return undefined;
  const principal = identity.getPrincipal();
  return principal.isAnonymous() ? undefined : principal.toText();
}

export function useInstallations() {
  const { actor } = useActor(createActor);
  return useQuery<InstallationView[]>({
    queryKey: installationsKey,
    queryFn: async () => {
      if (!actor) return [];
      return actor.listInstallations();
    },
    // Enable on the actor alone (not `!isFetching`): the actor query is
    // staleTime: Infinity, so gating on isFetching can leave the list disabled
    // and stop the interval from ever firing. Online status and last-seen are
    // derived by the backend at read time, so each refetch reflects new reports.
    enabled: !!actor,
    refetchInterval: LIST_REFRESH_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  });
}

/** The backend's stale threshold in nanoseconds (5 minutes by default). */
export function useStaleThreshold() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<bigint>({
    queryKey: staleThresholdKey,
    queryFn: async () => {
      if (!actor) return 0n;
      return actor.getStaleThreshold();
    },
    enabled: !!actor && !isFetching,
    staleTime: Number.POSITIVE_INFINITY,
  });
}

/**
 * Whether the current caller is the owner. Keyed on the principal so it
 * refetches whenever the signed-in user changes (sign-in / sign-out).
 */
export function useIsCallerOwner() {
  const { actor } = useActor(createActor);
  const principal = usePrincipal();
  return useQuery<boolean>({
    queryKey: [...isOwnerKey, principal ?? "anonymous"],
    queryFn: async () => {
      if (!actor) return false;
      return actor.isCallerOwner();
    },
    enabled: !!actor,
    staleTime: 30_000,
  });
}

/**
 * The owner-only report token for one installation. Enabled only when the
 * caller is the owner; a non-owner never triggers the trapping call.
 */
export function useInstallationReport(id: bigint, enabled: boolean) {
  const { actor } = useActor(createActor);
  return useQuery<InstallationReport | null>({
    queryKey: installationReportKey(id),
    queryFn: async () => {
      if (!actor) return null;
      return actor.getInstallationReport(id);
    },
    enabled: !!actor && enabled,
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
  });
}

export function useAddInstallation() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      name: string;
      address: string;
      statusEndpoint: string;
      note: string;
    }) => {
      if (!actor) throw new Error("Backend is not ready");
      return actor.addInstallation(
        input.name,
        input.address,
        input.statusEndpoint,
        input.note,
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: installationsKey });
    },
  });
}

export function useUpdateInstallation() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      id: bigint;
      name: string;
      address: string;
      statusEndpoint: string;
      note: string;
    }) => {
      if (!actor) throw new Error("Backend is not ready");
      return actor.updateInstallation(
        input.id,
        input.name,
        input.address,
        input.statusEndpoint,
        input.note,
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: installationsKey });
    },
  });
}

export function useRemoveInstallation() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("Backend is not ready");
      return actor.removeInstallation(id);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: installationsKey });
    },
  });
}
