import axios, { type AxiosError } from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

// Extra options we attach to each request so the interceptor can refresh the JWT
declare module "axios" {
  interface AxiosRequestConfig {
    refreshToken?: string;
    onJwtRefreshed?: (jwt: string) => void;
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

// One shared axios instance. Tokens are passed per request (not stored here),
// so one user's token can never leak into another user's request.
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
    config.onJwtRefreshed?.(jwtToken); // let the caller save the new JWT

    config.headers.Authorization = `Bearer ${jwtToken}`;
    return axiosInstance.request(config);
  }

  return Promise.reject(err);
});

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

// A sensor reading, as returned by GET /devices/reading (device is populated)
export interface Reading {
  _id: string;
  timestamp: string; // ISO date
  device: Pick<Device, "_id" | "deviceId" | "name"> | null; // null if the device was deleted
  percent: number; // 0–100
  ml: number;
  heightCm: number;
  distanceMm: number;
}

// Request options for endpoints that need a logged-in user:
// sends the JWT and lets the interceptor refresh it if it has expired.
const withAuth = (
  jwt: string,
  rfToken: string,
  onJwtRefreshed?: (jwt: string) => void,
) => ({
  headers: { Authorization: `Bearer ${jwt}` },
  refreshToken: rfToken,
  onJwtRefreshed,
});

const agent = {
  auth: {
    // POST /auth/login
    login: (username: string, password: string) =>
      axiosInstance.post<LoginResponse>("/auth/login", { username, password }),

    // POST /auth/register
    register: (username: string, password: string) =>
      axiosInstance.post<User>("/auth/register", { username, password }),

    // GET /auth/me — the logged-in user
    getUser: (
      jwt: string,
      rfToken: string,
      onJwtRefreshed?: (jwt: string) => void,
    ) =>
      axiosInstance.get<User>(
        "/auth/me",
        withAuth(jwt, rfToken, onJwtRefreshed),
      ),
  },

  device: {
    // POST /devices — register a device { deviceId, name } → the created device
    create: (
      payload: CreateDevicePayload,
      jwt: string,
      rfToken: string,
      onJwtRefreshed?: (jwt: string) => void,
    ) =>
      axiosInstance.post<Device>(
        "/devices",
        payload,
        withAuth(jwt, rfToken, onJwtRefreshed),
      ),

    // GET /devices/reading — device readings from the DB
    getReadings: (
      jwt: string,
      rfToken: string,
      onJwtRefreshed?: (jwt: string) => void,
    ) =>
      axiosInstance.get<Reading[]>(
        "/devices/readings",
        withAuth(jwt, rfToken, onJwtRefreshed),
      ),
  },
};

export default agent;
