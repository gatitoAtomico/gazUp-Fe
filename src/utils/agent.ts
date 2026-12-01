import axios, { type AxiosError } from "axios";
import { getJwt, getRfToken, saveJwt } from "@/utils/session";
import type { LevelStatus } from "@/utils/cylinder";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

// Extra options we attach to each request so the interceptors can refresh the JWT
declare module "axios" {
  interface AxiosRequestConfig {
    refreshToken?: string; // server-side calls only: the refresh token to use on a 403
    _retry?: boolean;
  }
}

// Exchanges the refresh token for a new JWT (backend: POST /auth/refresh)
export const refreshToken = async (rfToken: string): Promise<string> => {
  const res = await axios.post<{ jwtToken: string }>(
    `${API_URL}/auth/refresh`,
    {
      refreshToken: rfToken,
    },
  );
  return res.data.jwtToken;
};

// ─── Browser session ─────────────────────────────────────────────────────────

export class SessionExpiredError extends Error {
  constructor() {
    super("Your session has expired — please log in again");
  }
}

let pendingRefresh: Promise<string> | null = null;

// Browser only. Gets a new JWT with the rfToken cookie and saves it.
// Requests that fail at the same time share one refresh instead of each starting their own.
export const refreshSession = (): Promise<string> => {
  pendingRefresh ??= (async () => {
    const rfToken = getRfToken();
    if (!rfToken) throw new SessionExpiredError();
    try {
      const jwt = await refreshToken(rfToken);
      saveJwt(jwt);
      return jwt;
    } catch {
      throw new SessionExpiredError(); // refresh token expired or invalid
    }
  })().finally(() => {
    pendingRefresh = null;
  });
  return pendingRefresh;
};

// ─── Axios instances ─────────────────────────────────────────────────────────

// For public endpoints, and for server-side calls that pass their tokens explicitly.
// It's shared by every user on the server, so it never stores a token itself.
const axiosInstance = axios.create({ baseURL: API_URL });

axiosInstance.interceptors.response.use(undefined, async (err: AxiosError) => {
  const config = err.config;

  // 403 = JWT expired (see backend auth.middleware.ts) → refresh once and retry
  if (
    err.response?.status === 403 &&
    config &&
    config.refreshToken &&
    !config._retry
  ) {
    config._retry = true; // avoid an infinite loop if the retry also fails

    const jwtToken = await refreshToken(config.refreshToken);
    config.headers.Authorization = `Bearer ${jwtToken}`;
    return axiosInstance.request(config);
  }

  return Promise.reject(err);
});

// For authenticated calls made from the browser: the JWT comes from the cookie
// automatically and is refreshed when it expires, so callers pass no tokens.
const browserInstance = axios.create({ baseURL: API_URL });

browserInstance.interceptors.request.use(async (config) => {
  if (typeof window === "undefined") {
    throw new Error(
      "This endpoint is browser-only. On the server, read the cookies with next/headers and pass the tokens explicitly.",
    );
  }
  // No JWT cookie (e.g. it expired) but maybe still a refresh token → refresh first
  const jwt = getJwt() ?? (await refreshSession());
  config.headers.Authorization = `Bearer ${jwt}`;
  return config;
});

browserInstance.interceptors.response.use(undefined, async (err: AxiosError) => {
  const config = err.config;

  // 403 = JWT expired → refresh once and retry (the request interceptor picks up the new JWT)
  if (err.response?.status === 403 && config && !config._retry) {
    config._retry = true;
    await refreshSession();
    return browserInstance.request(config);
  }

  return Promise.reject(err);
});

// ─── Types ───────────────────────────────────────────────────────────────────

export interface User {
  _id: string;
  username: string;
  createdAt: string;
}

export interface LoginResponse {
  message: string;
  response: { jwt: string; refreshToken: string };
}

// Payload for POST /devices
export interface CreateDevicePayload {
  deviceId: string;
  name: string;
}

// A registered device, as returned by POST /devices
export interface Device {
  _id: string;
  deviceId: string;
  name: string;
  createdAt: string; // ISO date
}

// A sensor reading, as returned by GET /devices/readings (device is populated)
export interface Reading {
  _id: string;
  timestamp: string; // ISO date
  device: Pick<Device, "_id" | "deviceId" | "name"> | null; // the backend leaves out deleted devices
  percent: number; // 0–100
  ml: number;
  heightCm: number;
  distanceMm: number;
}

// Query params of GET /devices/readings
export interface ReadingsQuery {
  status: LevelStatus; // critical < 20% ≤ warning < 40% ≤ ok
  page?: number; // whole number ≥ 1, default 1
  limit?: number; // whole number 1–50, default 6
}

// GET /devices/readings — one page of the latest reading per device in one status,
// sorted by percent ascending
export interface ReadingsPage {
  items: Reading[];
  page: number;
  limit: number;
  total: number; // devices in this status, across all pages
}

// Socket "reading" event — sent only to the owner of the device
export interface ReadingEvent {
  deviceId: string; // device _id
  previousStatus: LevelStatus | null; // null on the device's first reading
  status: LevelStatus;
  reading: Reading;
}

// ─── Endpoints ───────────────────────────────────────────────────────────────

const agent = {
  auth: {
    // POST /auth/login
    login: (username: string, password: string) =>
      axiosInstance.post<LoginResponse>("/auth/login", { username, password }),

    // POST /auth/register
    register: (username: string, password: string) =>
      axiosInstance.post<User>("/auth/register", { username, password }),

    // GET /auth/me — the logged-in user.
    // Called on the server (src/app/page.tsx), so the tokens are passed in explicitly.
    getUser: (jwt: string, rfToken: string) =>
      axiosInstance.get<User>("/auth/me", {
        headers: { Authorization: `Bearer ${jwt}` },
        refreshToken: rfToken,
      }),
  },

  // Browser only — tokens come from the cookies automatically
  device: {
    // POST /devices — register a device { deviceId, name } → the created device
    create: (payload: CreateDevicePayload) =>
      browserInstance.post<Device>("/devices", payload),

    // GET /devices/readings?status=&page=&limit= — one page of one status
    getReadings: (params: ReadingsQuery) =>
      browserInstance.get<ReadingsPage>("/devices/readings", { params }),
  },
};

export default agent;
