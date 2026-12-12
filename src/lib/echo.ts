"use client";

import type Echo from "laravel-echo";
import { ENV } from "@/constants/env";
import { api } from "@/lib/axios";

type PusherEcho = Echo<"pusher">;

let echoPromise: Promise<PusherEcho> | null = null;

/**
 * Lazily creates one Laravel Echo client (browser only).
 * Private channels are authorised through POST /api/broadcasting/auth with the admin Bearer token.
 */
export function getEcho(): Promise<PusherEcho> {
  if (typeof window === "undefined") return Promise.reject(new Error("Echo is browser-only"));
  if (echoPromise) return echoPromise;

  echoPromise = (async () => {
    const [{ default: EchoClass }, { default: Pusher }] = await Promise.all([import("laravel-echo"), import("pusher-js")]);
    const tls = ENV.PUSHER_SCHEME === "https";
    const options = {
      broadcaster: "pusher",
      Pusher,
      key: ENV.PUSHER_APP_KEY,
      cluster: ENV.PUSHER_APP_CLUSTER,
      wsHost: ENV.PUSHER_HOST,
      wsPort: ENV.PUSHER_PORT,
      wssPort: ENV.PUSHER_PORT,
      forceTLS: tls,
      disableStats: true,
      enabledTransports: ["ws", "wss"],
      authorizer: (channel: { name: string }) => ({
        authorize: (socketId: string, callback: (error: unknown, data: unknown) => void) => {
          api
            .post("/api/broadcasting/auth", { socket_id: socketId, channel_name: channel.name })
            .then((res) => callback(null, res.data))
            .catch((err) => callback(err, null));
        },
      }),
    };
    return new EchoClass(options as unknown as ConstructorParameters<typeof EchoClass<"pusher">>[0]);
  })();

  echoPromise.catch(() => {
    echoPromise = null;
  });
  return echoPromise;
}

/** Close the socket (e.g. on logout) */
export async function disconnectEcho(): Promise<void> {
  if (!echoPromise) return;
  const echo = await echoPromise.catch(() => null);
  echo?.disconnect();
  echoPromise = null;
}
