"use client";

import { useEffect, useMemo, useState } from "react";
import useSWR, { mutate as globalMutate } from "swr";
import { io } from "socket.io-client";
import agent, {
  refreshSession,
  type Reading,
  type ReadingEvent,
} from "@/utils/agent";
import { getJwt } from "@/utils/session";
import { STATUSES, type LevelStatus } from "@/utils/cylinder";

const isStatus = (value: unknown): value is LevelStatus =>
  STATUSES.includes(value as LevelStatus);

// Page sizes the user can pick (the backend allows a limit of 1–50); the first is the default
export const PAGE_SIZES = [5, 10, 50];

// Socket readings arriving within this time cause one refetch, not one each (ms)
const REFETCH_DELAY = 1000;

// SWR cache key of one page of one status
const readingsKey = (status: LevelStatus, page: number, limit: number) =>
  ["readings", status, page, limit] as const;

// Refetch all statuses, or only the ones given.
// Call it after something changes the readings, e.g. registering a device.
export const refreshReadings = (statuses?: LevelStatus[]) =>
  globalMutate(
    (key) =>
      Array.isArray(key) &&
      key[0] === "readings" &&
      (!statuses || statuses.includes(key[1] as LevelStatus)),
  );

// One cylinder on the dashboard = the latest reading of one device
export interface Cylinder {
  id: string; // device _id
  deviceId: string;
  name: string;
  status: LevelStatus; // the status the backend put it in
  level: number; // %
  ml: number;
  heightCm: number;
  distanceMm: number;
  lastUpdated: string; // ISO date
}

const toCylinder = (r: Reading, status: LevelStatus): Cylinder | null =>
  r.device
    ? {
        id: r.device._id,
        deviceId: r.device.deviceId,
        name: r.device.name,
        status,
        level: Math.max(0, Math.min(100, Math.round(r.percent))),
        ml: r.ml,
        heightCm: r.heightCm,
        distanceMm: r.distanceMm,
        lastUpdated: r.timestamp,
      }
    : null;

// One page of one status (GET /devices/readings?status=&page=&limit=), lowest level first.
// The response's `total` tells how many devices the status has, so how many pages there are.
export function useReadings(status: LevelStatus, page: number, limit: number) {
  const { data, error, isLoading, mutate } = useSWR(
    readingsKey(status, page, limit),
    async () =>
      (await agent.device.getReadings({ status, page, limit })).data,
    { keepPreviousData: true }, // keep showing the old page while the next one loads
  );

  const cylinders = useMemo(
    () =>
      data?.items
        .map((r) => toCylinder(r, status))
        .filter((c): c is Cylinder => c !== null),
    [data, status],
  );

  return {
    cylinders,
    total: data?.total ?? 0, // all devices in this status, across all pages
    error: error as Error | undefined,
    // Nothing to show yet: the very first load (also true during server render).
    // Not true when changing page — then `data` is still the previous page (keepPreviousData).
    isLoading: !data && !error,
    // Changing page: SWR's isLoading means "this page isn't cached yet", while the previous
    // page is still on screen → only this section shows a small spinner.
    isPageLoading: isLoading && !!data,
    retry: () => mutate(),
  };
}

export type ReadingsResult = ReturnType<typeof useReadings>;

// Socket connection: when a board sends a reading, refetch only the statuses it can have changed.
export function useLiveReadings() {
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    const socket = io(process.env.NEXT_PUBLIC_API_URL, {
      // a function, so every (re)connect sends the newest JWT from the cookie
      auth: (cb) => cb({ token: getJwt() }),
    });

    let firstConnect = true;
    socket.on("connect", () => {
      setIsLive(true);
      // after a reconnect, fetch again in case readings arrived while we were offline
      if (!firstConnect) refreshReadings();
      firstConnect = false;
    });
    socket.on("disconnect", () => setIsLive(false));

    // The server rejected the JWT (see backend utils/socket.ts)
    socket.on("connect_error", async (err) => {
      setIsLive(false);
      if (err.message !== "tokenExpired") return;
      try {
        await refreshSession(); // saves the new JWT in the cookie
        socket.connect(); // try again with the new JWT
      } catch {
        // refresh token expired too, the next page load sends the user to login
      }
    });

    // The server only sends readings of the user's own devices.
    // Refetch the statuses the device left and joined (often the same one).
    // Readings arriving within REFETCH_DELAY are grouped into one refetch
    // (SWR's mutate doesn't dedupe, it always starts a new request).
    const pending = new Set<LevelStatus>();
    let refetchAll = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    socket.on("reading", (event: Partial<ReadingEvent>) => {
      // The backend currently sends just the reading, without status/previousStatus
      // (gazUP-BE device.controller.ts receiveReading) → we can't tell which sections
      // changed, so refetch all of them.
      if (isStatus(event.status)) {
        pending.add(event.status);
        if (isStatus(event.previousStatus)) pending.add(event.previousStatus);
      } else {
        refetchAll = true;
      }
      timer ??= setTimeout(() => {
        refreshReadings(refetchAll ? undefined : [...pending]);
        pending.clear();
        refetchAll = false;
        timer = undefined;
      }, REFETCH_DELAY);
    });

    return () => {
      clearTimeout(timer);
      socket.disconnect();
    };
  }, []);

  return isLive;
}
