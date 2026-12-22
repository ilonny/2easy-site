"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { getTokenFromLocalStorage } from "@/auth/utils";
import { toast } from "react-toastify";
import { unauthorizedRedirectPath } from "@/app/marathons/lib/paths";
import { captureClientError } from "@/lib/sentry";
import { injectTraceHeaders } from "@/lib/otel/headers";
import { getOrCreateSessionId } from "@/lib/otel/session";

export const ApiProvider = ({ children }) => {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            throwOnError: false,
            refetchOnWindowFocus: false,
          },
          mutations: {
            retry: 0,
            throwOnError: false,
          },
        },
      })
  );

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};
// Same build is opened as https://2easyeng.com, https://2easyeng.ru, or http://<ip>.
// .com uses NEXT_PUBLIC_BASE_URL, .ru uses its own API host, the IP site uses :8889.
const DIRECT_IP_BASE_URL = "http://89.111.152.174:8889";
const RU_API_BASE_URL = "https://api.2easyeng.ru";

const envBaseUrl = () =>
  process.env.NEXT_PUBLIC_BASE_URL?.replace("/undefined", "") ?? "";

const matchesDomain = (hostname: string, domain: string) =>
  hostname === domain ||
  hostname === `www.${domain}` ||
  hostname.endsWith(`.${domain}`);

export const getBaseUrl = () => {
  if (typeof window === "undefined") return envBaseUrl();
  const { protocol, hostname } = window.location;
  const host = hostname.toLowerCase();
  // Localhost → prod API (NEXT_PUBLIC_BASE_URL), not local backend
  if (host === "localhost" || host === "127.0.0.1") {
    return (envBaseUrl() || DIRECT_IP_BASE_URL).replace(/\/$/, "");
  }
  if (protocol !== "https:") return DIRECT_IP_BASE_URL;
  if (matchesDomain(host, "2easyeng.ru")) return RU_API_BASE_URL;
  if (matchesDomain(host, "2easyeng.com")) return envBaseUrl();
  return DIRECT_IP_BASE_URL;
};

export const getApiUrl = () => `${getBaseUrl()}/api`;

export const getFormData = (object) =>
  Object.keys(object).reduce((formData, key) => {
    formData.append(key, object[key]);
    return formData;
  }, new FormData());

type TParams = {
  path: string;
  data?: any;
  isSecure?: boolean;
  signal?: AbortSignal;
  /** Explicit request scope wins over the persisted workspace selection. */
  workspaceScope?: "personal" | "school";
  schoolId?: number | null;
  actingTeacherUserId?: number | null;
};

const SERVER_UNAVAILABLE_MESSAGE =
  "Сервер временно недоступен. Попробуйте позже";
const INVALID_RESPONSE_MESSAGE = "Некорректный ответ сервера";

const mapHeaders = (params: TParams) => {
  const headers: Headers = new Headers();
  const { isSecure } = params;
  headers.append("Content-Type", "application/json");
  // Advertise catalog v2 capability; server v2 routes are path-based and do not require this.
  headers.append("X-Client-Catalog", "v2");
  const sessionId = getOrCreateSessionId();
  if (sessionId) headers.append("X-Session-Id", sessionId);
  try {
    injectTraceHeaders(headers);
  } catch {
    // Tracing must not break API calls.
  }
  if (isSecure) {
    const token = getTokenFromLocalStorage();
    headers.append("Authorization", `Bearer ${token || ""}`);
    try {
      const schoolId = Number(params.schoolId);
      const actingTeacherUserId = Number(params.actingTeacherUserId);
      if (schoolId > 0) headers.append("X-School-Id", String(schoolId));
      else if (
        params.workspaceScope === "personal" ||
        actingTeacherUserId > 0
      ) {
        headers.append("X-Workspace-Scope", "personal");
      }
      if (actingTeacherUserId > 0) {
        headers.append("X-Acting-Teacher-Id", String(actingTeacherUserId));
      }
    } catch {
      // ignore (SSR / private mode)
    }
  }
  return headers;
};

const defaultMessageForStatus = (status: number) => {
  if (status >= 500) return SERVER_UNAVAILABLE_MESSAGE;
  if (status === 401) return "Ошибка авторизации, пожалуйста, авторизуйтесь заново";
  return "Что-то пошло не так";
};

/**
 * Wraps a fetch Response so `.json()` never throws on HTML/empty 500 bodies
 * and always returns a `{ success, status, message, ... }` shaped object on errors.
 */
const withSafeJson = async (res: Response): Promise<Response> => {
  const text = await res.text();
  let parsed: any = null;
  let parseFailed = false;

  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parseFailed = true;
      parsed = null;
    }
  } else {
    parsed = {};
  }

  let data: any;
  if (parseFailed) {
    data = {
      success: false,
      status: res.status,
      message:
        res.status >= 500 ? SERVER_UNAVAILABLE_MESSAGE : INVALID_RESPONSE_MESSAGE,
    };
  } else if (!res.ok) {
    const base =
      parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? parsed
        : {};
    data = {
      ...base,
      success: false,
      status: base.status ?? res.status,
      message: base.message || defaultMessageForStatus(res.status),
    };
  } else {
    data = parsed;
  }

  const safeResponse = {
    ok: res.ok,
    status: res.status,
    statusText: res.statusText,
    headers: res.headers,
    url: res.url,
    redirected: res.redirected,
    type: res.type,
    bodyUsed: true,
    json: async () => data,
    text: async () => text,
    clone: () => safeResponse as unknown as Response,
  };

  return safeResponse as unknown as Response;
};

const safeFetch = async (
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> => {
  try {
    const res = await fetch(input, init);
    return withSafeJson(res);
  } catch (error) {
    if ((error as DOMException)?.name === "AbortError") {
      throw error;
    }
    captureClientError(error, { source: "network", url: String(input) });
    return {
      ok: false,
      status: 0,
      statusText: "Network Error",
      headers: new Headers(),
      url: String(input),
      redirected: false,
      type: "error",
      bodyUsed: true,
      json: async () => ({
        success: false,
        status: 0,
        message: SERVER_UNAVAILABLE_MESSAGE,
      }),
      text: async () => "",
      clone() {
        return this as unknown as Response;
      },
    } as unknown as Response;
  }
};

export const checkResponse = (
  res: {
    success: boolean;
    message?: string;
    successMessage?: string;
    warning?: boolean;
    status?: number;
    needRedirect?: boolean | string;
    needSubscription?: boolean;
  },
  skipToast?: boolean,
  skipNeedSubscription?: boolean,
) => {
  if (res?.status === 401) {
    const nextPath = unauthorizedRedirectPath(window.location.pathname);
    if (nextPath) {
      window.location.pathname = nextPath;
    }
    return;
  }
  if ((res?.status || 0) >= 500 || res?.status === 0) {
    captureClientError(new Error(res?.message || "API server error"), {
      source: "api",
      status: res?.status,
    });
  }
  if (skipToast) {
    return;
  }
  if (res?.success && res?.warning) {
    toast(res?.message ? res?.message : "Что-то пошло не так", {
      type: "error",
    });
    return;
  }
  if (!res?.success) {
    toast(res?.message ? res?.message : "Что-то пошло не так", {
      type: "error",
    });
    if (res?.needSubscription && !skipNeedSubscription) {
      // Same guard as 401→/login: assigning pathname to the current path
      // reloads the page. On /subscription that creates an infinite loop when
      // school APIs also return needSubscription (expired personal sub).
      const path = window.location.pathname.replace(/\/$/, "") || "/";
      if (path !== "/subscription") {
        window.location.pathname = "/subscription";
      }
      return;
    }
    if (res?.needRedirect) {
      window.location.pathname =
        typeof res.needRedirect === "string" ? res.needRedirect : "/";
    }
    return;
  }
  if (res?.success && res?.successMessage) {
    toast(res?.successMessage, {
      type: "success",
    });
  }
};

export const fetchPostJson = (params: TParams) => {
  const { path, data, signal } = params;
  const headers = mapHeaders(params);
  const url = (getApiUrl() + path).replace("/undefined", "");
  return safeFetch(url, {
    method: "POST",
    body: JSON.stringify(data),
    headers,
    signal,
  });
};

/**
 * Binary POST (e.g. audio/mpeg). Must not go through withSafeJson —
 * that consumes the body as text and strips `.blob()`.
 */
export const fetchPostBlob = async (params: TParams): Promise<Response> => {
  const { path, data, signal } = params;
  const headers = mapHeaders(params);
  const url = (getApiUrl() + path).replace("/undefined", "");

  try {
    return await fetch(url, {
      method: "POST",
      body: JSON.stringify(data),
      headers,
      signal,
    });
  } catch (error) {
    if ((error as DOMException)?.name === "AbortError") {
      throw error;
    }

    return {
      ok: false,
      status: 0,
      statusText: "Network Error",
      headers: new Headers(),
      url,
      redirected: false,
      type: "error",
      bodyUsed: true,
      json: async () => ({
        success: false,
        status: 0,
        message: SERVER_UNAVAILABLE_MESSAGE,
      }),
      text: async () => "",
      blob: async () => new Blob(),
      clone() {
        return this as unknown as Response;
      },
    } as unknown as Response;
  }
};

export const fetchPostMultipart = (params: TParams) => {
  const { path, data } = params;
  const headers = mapHeaders(params);
  headers.set("Content-Type", "multipart/form-data");
  headers.delete("Content-Type");
  const url = (getApiUrl() + path).replace("/undefined", "");
  return safeFetch(url, {
    method: "POST",
    body: data,
    headers,
  });
};

export type TUploadProgress = {
  loaded: number;
  total: number;
};

/** Multipart upload with byte progress (XHR). Resolves with parsed JSON body. */
export const fetchPostMultipartWithProgress = (params: {
  path: string;
  data: FormData;
  isSecure?: boolean;
  workspaceScope?: "personal" | "school";
  schoolId?: number | null;
  actingTeacherUserId?: number | null;
  onProgress?: (progress: TUploadProgress) => void;
  signal?: AbortSignal;
}): Promise<any> => {
  const { path, data, isSecure, onProgress, signal } = params;
  const url = (getApiUrl() + path).replace("/undefined", "");

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);

    if (isSecure) {
      const token = getTokenFromLocalStorage();
      xhr.setRequestHeader("Authorization", `Bearer ${token || ""}`);
      const schoolId = Number(params.schoolId);
      const actingTeacherUserId = Number(params.actingTeacherUserId);
      if (schoolId > 0) xhr.setRequestHeader("X-School-Id", String(schoolId));
      else if (
        params.workspaceScope === "personal" ||
        actingTeacherUserId > 0
      ) {
        xhr.setRequestHeader("X-Workspace-Scope", "personal");
      }
      if (actingTeacherUserId > 0) {
        xhr.setRequestHeader(
          "X-Acting-Teacher-Id",
          String(actingTeacherUserId),
        );
      }
    }

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      onProgress?.({ loaded: event.loaded, total: event.total });
    };

    xhr.onload = () => {
      let json: any = null;
      try {
        json = JSON.parse(xhr.responseText || "{}");
      } catch {
        json = {
          success: false,
          message:
            xhr.status >= 500
              ? SERVER_UNAVAILABLE_MESSAGE
              : INVALID_RESPONSE_MESSAGE,
          status: xhr.status,
        };
      }
      if (!xhr.status || xhr.status >= 400) {
        json = {
          ...(json && typeof json === "object" ? json : {}),
          success: false,
          status: xhr.status,
          message:
            json?.message ||
            (xhr.status >= 500
              ? SERVER_UNAVAILABLE_MESSAGE
              : "Что-то пошло не так"),
        };
      }
      if (xhr.status === 401) {
        json = { ...json, status: 401, success: false };
      }
      resolve(json);
    };

    xhr.onerror = () => {
      resolve({
        success: false,
        status: 0,
        message: SERVER_UNAVAILABLE_MESSAGE,
      });
    };

    xhr.onabort = () => {
      reject(new DOMException("Aborted", "AbortError"));
    };

    if (signal) {
      if (signal.aborted) {
        xhr.abort();
        return;
      }
      signal.addEventListener("abort", () => xhr.abort(), { once: true });
    }

    xhr.send(data);
  });
};

export const fetchGet = (params: TParams) => {
  const { path, signal } = params;
  // if (params.isSecure && !getTokenFromLocalStorage()) {
  //   return;
  // }
  const headers = mapHeaders(params);
  const url = (getApiUrl() + path).replace("/undefined", "");
  return safeFetch(url, {
    method: "GET",
    headers,
    signal,
  });
};

export const fetchPatch = (params: TParams) => {
  const { path, data } = params;
  const headers = mapHeaders(params);
  const url = (getApiUrl() + path).replace("/undefined", "");
  return safeFetch(url, {
    method: "PATCH",
    body: JSON.stringify(data),
    headers,
  });
};

export const fetchPut = (params: TParams) => {
  const { path, data } = params;
  const headers = mapHeaders(params);
  const url = (getApiUrl() + path).replace("/undefined", "");
  return safeFetch(url, {
    method: "PUT",
    body: JSON.stringify(data),
    headers,
  });
};

export const fetchDelete = (params: TParams) => {
  const { path, data } = params;
  const headers = mapHeaders(params);
  const url = (getApiUrl() + path).replace("/undefined", "");
  // Always send a JSON object — Content-Type is application/json, and
  // JSON.stringify(undefined) would omit the body (parser edge cases).
  return safeFetch(url, {
    method: "DELETE",
    body: JSON.stringify(data ?? {}),
    headers,
  });
};
