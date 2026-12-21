import type React from "react";
import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, push: vi.fn() }) }));
const disconnectEcho = vi.fn(async () => undefined);
vi.mock("@/lib/echo", () => ({ disconnectEcho: () => disconnectEcho() }));

import { AuthProvider, useAuth } from "@/context/AuthContext";
import { api } from "@/lib/axios";

const signIn = () => {
  localStorage.setItem("token", "token-A");
  localStorage.setItem("role", "admin");
};

function setup() {
  const client = new QueryClient();
  client.setQueryData(["wallet-charges"], [{ id: 1, amount: 500 }]);
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
  const { result } = renderHook(() => useAuth(), { wrapper });
  return { client, auth: () => result.current };
}

const respond401 = () => {
  api.defaults.adapter = async (config) =>
    Promise.reject(Object.assign(new Error("401"), { isAxiosError: true, config, response: { status: 401, data: {}, headers: {}, config } }));
};

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  replace.mockClear();
  disconnectEcho.mockClear();
});
afterEach(() => vi.restoreAllMocks());

describe("session end clears the previous user's data", () => {
  it("logout() empties the query cache and closes the socket", () => {
    signIn();
    const { client, auth } = setup();
    expect(client.getQueryData(["wallet-charges"])).toBeDefined();
    act(() => auth().logout());
    expect(client.getQueryData(["wallet-charges"])).toBeUndefined();
    expect(disconnectEcho).toHaveBeenCalledTimes(1);
  });

  it("an expired token (401 from the API) does the same", async () => {
    signIn();
    const { client } = setup();
    respond401();
    await act(async () => {
      await api.get("/admin/anything").catch(() => undefined);
    });
    expect(localStorage.getItem("token")).toBeNull();
    expect(client.getQueryData(["wallet-charges"])).toBeUndefined();
    expect(disconnectEcho).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith("/auth/login");
  });

  it("logout in another tab does the same", () => {
    signIn();
    const { client } = setup();
    act(() => {
      localStorage.clear();
      window.dispatchEvent(new StorageEvent("storage", { key: "token" }));
    });
    expect(client.getQueryData(["wallet-charges"])).toBeUndefined();
    expect(disconnectEcho).toHaveBeenCalledTimes(1);
  });

  it("does nothing on first load or for a guest page without a session", async () => {
    const { client } = setup();
    expect(client.getQueryData(["wallet-charges"])).toBeDefined();
    respond401();
    await act(async () => {
      await api.get("/event-login/abc").catch(() => undefined);
    });
    expect(replace).not.toHaveBeenCalled();
    expect(disconnectEcho).not.toHaveBeenCalled();
  });
});
