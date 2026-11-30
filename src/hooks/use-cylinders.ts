'use client';

import useSWR from 'swr';
import { getCookie, setCookie } from 'cookies-next/client';
import agent, { type Reading } from '@/utils/agent';

const TWO_DAYS_IN_SECONDS = 2 * 24 * 60 * 60; // same as the login page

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

// Cookies are read when the request runs (not at render), so a JWT refreshed
// by an earlier request is always picked up.
const fetchReadings = async () => {
  const jwt = getCookie('jwt');
  const rfToken = getCookie('rfToken');
  if (!jwt || !rfToken) throw new Error('Your session has expired — please log in again');

  const { data } = await agent.device.getReadings(jwt, rfToken, (newJwt) =>
    setCookie('jwt', newJwt, { maxAge: TWO_DAYS_IN_SECONDS }),
  );
  return data;
};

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

// Latest level of every device, refreshed every 30 seconds.
export function useCylinders() {
  const { data, error, isLoading, isValidating, mutate } = useSWR(READINGS_KEY, fetchReadings, {
    refreshInterval: 30_000,
  });

  return {
    cylinders: data ? toCylinders(data) : undefined,
    error: error as Error | undefined,
    isLoading: isLoading || (!data && !error), // first load (also true during server render)
    isRefreshing: isValidating && !!data, // refetching while the previous data is still shown
    refresh: () => mutate(),
  };
}
