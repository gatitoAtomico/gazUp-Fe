import { getCookie, setCookie } from "cookies-next/client";

// Browser-side access to the auth cookies. On the server, read them with
// `cookies()` from next/headers instead (see src/app/page.tsx).

export const SESSION_MAX_AGE = 2 * 24 * 60 * 60; // 2 days, same as the backend refresh token

export const getJwt = () => getCookie("jwt");
export const getRfToken = () => getCookie("rfToken");

export const saveJwt = (jwt: string) =>
  setCookie("jwt", jwt, { maxAge: SESSION_MAX_AGE });

export const saveSession = (jwt: string, rfToken: string) => {
  saveJwt(jwt);
  setCookie("rfToken", rfToken, { maxAge: SESSION_MAX_AGE });
};
