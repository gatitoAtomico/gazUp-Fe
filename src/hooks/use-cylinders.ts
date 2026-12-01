'use client';

import { useEffect, useMemo, useState } from 'react';
import useSWR from 'swr';
import { io } from 'socket.io-client';
import agent, { refreshSession, type Reading, type ReadingsResponse } from '@/utils/agent';
import { getJwt } from '@/utils/session';
import { STATUSES, type LevelStatus } from '@/utils/cylinder';

// SWR cache key — call mutate(READINGS_KEY) to refetch (e.g. after registering a device)
export const READINGS_KEY = 'devices/reading';

// One cylinder on the dashboard = the latest reading of one device
export interface Cylinder {
  id: string; // device _id
  deviceId: string;
  name: string;
  status: LevelStatus; // the group the backend put it in
  level: number; // %
  ml: number;
  heightCm: number;
  distanceMm: number;
  lastUpdated: string; // ISO date
}

export type CylinderGroups = Record<LevelStatus, Cylinder[]>;

// The agent adds (and refreshes) the JWT from the cookies by itself
const fetchReadings = async () => (await agent.device.getReadings()).data;

const toCylinder = (r: Reading, status: LevelStatus): Cylinder | null =>
  r.device // null when the device was deleted — nothing to show it under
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

// The backend already groups the readings (critical / warning / ok) → keep its grouping
const toGroups = (data: ReadingsResponse): CylinderGroups => {
  const groups = {} as CylinderGroups;
  for (const status of STATUSES) {
    groups[status] = (data[status] ?? [])
      .map((r) => toCylinder(r, status))
      .filter((c): c is Cylinder => c !== null);
  }
  return groups;
};

// Latest level of every device, grouped by status: loaded with GET /devices/readings,
// and fetched again whenever the server's "reading" socket event says a board sent a new one.
export function useCylinders() {
  const { data, error, isLoading, isValidating, mutate } = useSWR(READINGS_KEY, fetchReadings);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    const socket = io(process.env.NEXT_PUBLIC_API_URL, {
      // a function, so every (re)connect sends the newest JWT from the cookie
      auth: (cb) => cb({ token: getJwt() }),
    });

    let firstConnect = true;
    socket.on('connect', () => {
      setIsLive(true);
      // after a reconnect, fetch again in case readings arrived while we were offline
      if (!firstConnect) mutate();
      firstConnect = false;
    });
    socket.on('disconnect', () => setIsLive(false));

    // The server rejected the JWT (see backend utils/socket.ts)
    socket.on('connect_error', async (err) => {
      setIsLive(false);
      if (err.message !== 'tokenExpired') return;
      try {
        await refreshSession(); // saves the new JWT in the cookie
        socket.connect(); // try again with the new JWT
      } catch {
        // refresh token expired too, the next page load sends the user to login
      }
    });

    // A board sent a new reading → refetch, so the backend decides which group it belongs in.
    // (SWR merges calls that arrive close together into one request.)
    socket.on('reading', () => {
      mutate();
    });

    return () => {
      socket.disconnect();
    };
  }, [mutate]);

  const groups = useMemo(() => (data ? toGroups(data) : undefined), [data]);
  const cylinders = useMemo(() => (groups ? STATUSES.flatMap((s) => groups[s]) : undefined), [groups]);

  return {
    groups,
    cylinders, // all groups in one list
    error: error as Error | undefined,
    isLoading: isLoading || (!data && !error), // first load (also true during server render)
    isRefreshing: isValidating && !!data, // refetching while the previous data is still shown
    isLive, // socket connected → updates arrive by themselves
    refresh: () => mutate(),
  };
}
