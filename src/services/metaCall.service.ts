import axios from "axios";
import { api } from "@/lib/axios";
import { parseApiError } from "@/utils/apiError";

/**
 * WhatsApp Business Calling API through the backend (/admin/whatsapp_call/*).
 * `phone_numer_id` is always the new_settings row id (e.g. 11), not Meta's phone number id.
 * Every response is wrapped as { status, http_code, data } — `status: false` carries Meta's error in data.error.
 */

/** Approved template that asks the customer to allow calls */
export const META_CALL_PERMISSION_TEMPLATE = "mazoom_call_permission_ar";

export type MetaCallAction = "pre_accept" | "accept" | "reject" | "terminate";

export interface MetaCallSession {
  sdp_type: "offer" | "answer";
  sdp: string;
}

export interface MetaCallLimit {
  time_period: string;
  current_usage: number;
  max_allowed: number;
}

/** GET /admin/whatsapp_call/permission → data */
export interface MetaCallPermission {
  messaging_product?: string;
  permission?: { status?: string; expiration_time?: number };
  actions?: Array<{ action_name: string; can_perform_action: boolean; limits?: MetaCallLimit[] }>;
}

interface MetaApiError {
  message?: string;
  code?: number;
  error_user_msg?: string;
  error_data?: { details?: string };
}

type MetaEnvelope<T> = {
  status?: boolean;
  http_code?: number;
  data?: (T & { error?: MetaApiError }) | null;
};

/** Meta's own error, returned by the backend with status:false */
export class MetaCallError extends Error {
  constructor(
    message: string,
    readonly code?: number,
    readonly httpCode?: number
  ) {
    super(message);
    this.name = "MetaCallError";
  }
}

const metaErrorText = (e?: MetaApiError | null) => e?.error_user_msg || e?.error_data?.details || e?.message || "";

function unwrap<T>(body: MetaEnvelope<T> | undefined): T {
  const error = body?.data?.error;
  if (body?.status === false || error) {
    throw new MetaCallError(metaErrorText(error) || "رفضت واتساب الطلب", error?.code, body?.http_code);
  }
  return (body?.data ?? {}) as T;
}

/** The message to show for a failed call request: Meta's reason when there is one */
export function metaCallErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof MetaCallError) return err.message || fallback;
  if (axios.isAxiosError<MetaEnvelope<unknown>>(err)) {
    const text = metaErrorText(err.response?.data?.data?.error);
    if (text) return text;
  }
  return parseApiError(err, fallback).message;
}

/** Customer number as the API wants it: country code, digits only, no "+" or "00" */
export function toWaPhone(raw: string): string {
  return String(raw ?? "")
    .replace(/\D/g, "")
    .replace(/^00/, "");
}

/** Statuses that mean the customer allowed calls */
const ALLOWED_STATUSES = new Set(["permanent", "temporary", "granted"]);

export interface MetaCallAbility {
  status?: string;
  /** The customer allowed calls (permanent or temporary) */
  allowed: boolean;
  /** A call can be started now — start_call.can_perform_action when Meta sends it */
  canCall: boolean;
  /** A permission request can be sent now (undefined when Meta didn't say) */
  canRequest?: boolean;
  startLimits?: MetaCallLimit[];
  requestLimits?: MetaCallLimit[];
  /** Unix seconds, for temporary permission */
  expiresAt?: number;
}

export function readMetaCallAbility(p: MetaCallPermission | null | undefined): MetaCallAbility {
  const status = p?.permission?.status;
  const allowed = Boolean(status && ALLOWED_STATUSES.has(status));
  const start = p?.actions?.find((a) => a.action_name === "start_call");
  const request = p?.actions?.find((a) => a.action_name === "send_call_permission_request");
  return {
    status,
    allowed,
    canCall: start ? start.can_perform_action === true : allowed,
    canRequest: request?.can_perform_action,
    startLimits: start?.limits,
    requestLimits: request?.limits,
    expiresAt: p?.permission?.expiration_time,
  };
}

export const metaCallService = {
  /** Step 1 — GET /admin/whatsapp_call/permission?phone&phone_numer_id */
  permission: async (phone: string, phoneNumerId: string | number): Promise<MetaCallPermission> => {
    const { data } = await api.get<MetaEnvelope<MetaCallPermission>>("/admin/whatsapp_call/permission", {
      params: { phone: toWaPhone(phone), phone_numer_id: Number(phoneNumerId) },
    });
    return unwrap(data);
  },

  /** Step 2 — sends the approved permission template to the customer */
  requestPermission: async (phone: string, phoneNumerId: string | number): Promise<void> => {
    const { data } = await api.post<MetaEnvelope<unknown>>("/admin/whatsapp_call/request_permission", {
      phone: toWaPhone(phone),
      phone_numer_id: Number(phoneNumerId),
      template_name: META_CALL_PERMISSION_TEMPLATE,
      language: "ar",
    });
    unwrap(data);
  },

  /**
   * Once per sending number. `callbackPermission` lets this number ask customers for call permission
   * (outgoing calls); turn it off for numbers that only receive calls (e.g. Egypt).
   */
  enable: async (phoneNumerId: string | number, opts: { callbackPermission: boolean }): Promise<void> => {
    const { data } = await api.post<MetaEnvelope<unknown>>("/admin/whatsapp_call/enable", {
      phone_numer_id: Number(phoneNumerId),
      status: "ENABLED",
      call_icon_visibility: "DEFAULT",
      callback_permission_status: opts.callbackPermission ? "ENABLED" : "DISABLED",
    });
    unwrap(data);
  },

  /** Step 3 — starts the call with the browser's WebRTC offer; returns Meta's call id (wacid…) */
  connect: async (phone: string, phoneNumerId: string | number, offerSdp: string): Promise<{ callId: string | null }> => {
    const { data } = await api.post<MetaEnvelope<{ calls?: Array<{ id?: string }>; success?: boolean }>>(
      "/admin/whatsapp_call/connect",
      {
        phone: toWaPhone(phone),
        phone_numer_id: Number(phoneNumerId),
        session: { sdp_type: "offer", sdp: offerSdp } satisfies MetaCallSession,
      }
    );
    const res = unwrap(data);
    return { callId: res.calls?.[0]?.id ?? null };
  },

  /** Step 5 — terminate an outgoing call, or pre_accept / accept / reject an incoming one */
  action: async (payload: {
    phoneNumerId: string | number;
    callId: string;
    action: MetaCallAction;
    session?: MetaCallSession;
  }): Promise<void> => {
    const { data } = await api.post<MetaEnvelope<unknown>>("/admin/whatsapp_call/action", {
      phone_numer_id: Number(payload.phoneNumerId),
      call_id: payload.callId,
      action: payload.action,
      ...(payload.session ? { session: payload.session } : {}),
    });
    unwrap(data);
  },
};
