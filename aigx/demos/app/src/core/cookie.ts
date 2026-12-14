import { IDLE_TIMEOUT_SECONDS } from "./config";

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge: IDLE_TIMEOUT_SECONDS,
  };
}
