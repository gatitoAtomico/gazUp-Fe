'use client';

import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { io } from 'socket.io-client';
import agent, { refreshSession, type Reading } from '@/utils/agent';
import { getJwt } from '@/utils/session';

// SWR cache key — call mutate(READINGS_KEY) to refetch (e.g. after registering a device)
export const READINGS_KEY = 'devices/reading';

// One cylinder on the dashboard = the latest reading of one device
export interface Cylinder {
  id: string; // device _id
  deviceId: string;
  name: string;
  level: number; // %
  ml: number;
  heightCm: number;
  distanceMm: number;
  lastUpdated: string; // ISO date
}

// The agent adds (and refreshes) the JWT from the cookies by itself
const fetchReadings = async () => (await agent.device.getReadings()).data;

// The API can return several readings per device → keep only the newest one for each.
const toCylinders = (readings: Reading[]): Cylinder[] => {
  const latest = new Map<string, Reading>();
  for (const r of readings) {
    if (!r.device) continue; // device was deleted — nothing to show it under
    const current = latest.get(r.device._id);
    if (!current || r.timestamp > current.timestamp) latest.set(r.device._id, r);
  }

  return [...latest.values()].map((r) => ({
    id: r.device!._id,
    deviceId: r.device!.deviceId,
    name: r.device!.name,
    level: Math.max(0, Math.min(100, Math.round(r.percent))),
    ml: r.ml,
    heightCm: r.heightCm,
    distanceMm: r.distanceMm,
    lastUpdated: r.timestamp,
  }));
};

// Latest level of every device: loaded once with GET /devices/readings,
// then kept up to date live by the server's "reading" socket event.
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

    // A board sent a new reading → put it at the top of the list (no refetch)
    socket.on('reading', (reading: Reading) => {
      mutate((prev) => [reading, ...(prev ?? [])].slice(0, 100), { revalidate: false });
    });

    return () => {
      socket.disconnect();
    };
  }, [mutate]);

  return {
    cylinders: data ? toCylinders(data) : undefined,
    error: error as Error | undefined,
    isLoading: isLoading || (!data && !error), // first load (also true during server render)
    isRefreshing: isValidating && !!data, // refetching while the previous data is still shown
    isLive, // socket connected → updates arrive by themselves
    refresh: () => mutate(),
  };
}
