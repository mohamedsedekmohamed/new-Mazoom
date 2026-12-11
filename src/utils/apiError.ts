import axios from "axios";
import type { ApiErrorResponseBody, ParsedApiError } from "@/types";

export function parseApiError(error: unknown, fallbackMessage = "حدث خطأ غير متوقع"): ParsedApiError {
  if (axios.isAxiosError<ApiErrorResponseBody>(error)) {
    const statusCode = error.response?.status ?? null;
    const data = error.response?.data;

    if (!error.response) {
      return {
        statusCode: null,
        category: "network",
        message: "تعذر الاتصال بالخادم، يرجى التحقق من اتصال الإنترنت",
        fieldErrors: {},
      };
    }

    const fieldErrors: Record<string, string> = {};
    let firstValidationMsg = "";

    if (data?.errors && typeof data.errors === "object") {
      for (const [key, messages] of Object.entries(data.errors)) {
        if (Array.isArray(messages) && messages.length > 0 && messages[0]) {
          fieldErrors[key] = messages[0];
          if (!firstValidationMsg) {
            firstValidationMsg = messages[0];
          }
        }
      }
    } else if (typeof data?.errors === "string") {
      firstValidationMsg = data.errors;
    }

    const nestedErrorMsg =
      typeof data?.error === "string"
        ? data.error
        : typeof data?.error === "object" && data.error !== null
        ? data.error.message
        : undefined;

    const message =
      firstValidationMsg ||
      data?.message ||
      nestedErrorMsg ||
      error.message ||
      fallbackMessage;

    if (statusCode === 401 || statusCode === 403) {
      return {
        statusCode,
        category: "auth",
        message,
        fieldErrors,
      };
    }

    if (statusCode === 422) {
      return {
        statusCode,
        category: "validation",
        message,
        fieldErrors,
      };
    }

    if (statusCode === 429) {
      return {
        statusCode,
        category: "rate-limit",
        message: message || "طلبات كثيرة جداً، يرجى المحاولة لاحقاً",
        fieldErrors,
      };
    }

    if (statusCode !== null && statusCode >= 500) {
      return {
        statusCode,
        category: "server",
        message: message || "خطأ في الخادم، يرجى المحاولة لاحقاً",
        fieldErrors,
      };
    }

    return {
      statusCode,
      category: "general",
      message,
      fieldErrors,
    };
  }

  if (error instanceof Error) {
    return {
      statusCode: null,
      category: "general",
      message: error.message || fallbackMessage,
      fieldErrors: {},
    };
  }

  return {
    statusCode: null,
    category: "general",
    message: fallbackMessage,
    fieldErrors: {},
  };
}
