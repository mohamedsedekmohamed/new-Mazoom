import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ isHydrated: true, isAuthenticated: true, role: "admin" }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }) }));
vi.mock("react-hot-toast", () => ({ default: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }) }));

import toast from "react-hot-toast";
import { api } from "@/lib/axios";
import { adminService } from "@/services/admin.service";
import PointSettingsPage from "@/app/(dashboard)/dashboard/point/page";

// The backend doc's samples
const ITEM = { id: 1, make_account: 10, new_user: 5, created_at: "2026-12-22T21:40:00.000000Z", updated_at: "2026-12-22T21:40:00.000000Z" };

const posts: { url: string; body: unknown }[] = [];
const originalAdapter = api.defaults.adapter;
function backend(item: typeof ITEM | null) {
  api.defaults.adapter = async (config) => {
    const ok = (data: unknown) => ({ data, status: 200, statusText: "OK", headers: {}, config });
    if (config.method === "post") {
      const body = JSON.parse(config.data as string) as { make_account: number; new_user: number };
      posts.push({ url: config.url!, body });
      return ok({ success: "You add data success", Item: { ...ITEM, ...body, updated_at: "2026-12-23T10:00:00.000000Z" } });
    }
    return ok(item ? { Item: item } : {});
  };
}
const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <PointSettingsPage />
    </QueryClientProvider>
  );
const field = (label: string) => screen.getByLabelText(new RegExp(label)) as HTMLInputElement;
const save = () => screen.getByRole("button", { name: /حفظ/ }) as HTMLButtonElement;

beforeEach(() => {
  posts.length = 0;
  vi.mocked(toast.success).mockClear();
});
afterEach(() => {
  cleanup();
  api.defaults.adapter = originalAdapter;
});

describe("adminService.pointSettings", () => {
  it("reads the saved row, or null before the first save", async () => {
    backend(ITEM);
    expect(await adminService.pointSettings.get()).toMatchObject({ make_account: 10, new_user: 5 });
    backend(null);
    expect(await adminService.pointSettings.get()).toBeNull();
  });
});

describe("/dashboard/point", () => {
  it("shows the saved points and saves a change as numbers", async () => {
    backend(ITEM);
    renderPage();
    await screen.findByRole("heading", { name: "النقاط" });
    await waitFor(() => expect(field("نقاط إنشاء حساب").value).toBe("10"));
    expect(field("نقاط مستخدم جديد").value).toBe("5");
    expect(screen.getByText(/^آخر تحديث: /)).toBeTruthy();
    // nothing changed yet
    expect(save().disabled).toBe(true);

    fireEvent.change(field("نقاط إنشاء حساب"), { target: { value: "20" } });
    expect(save().disabled).toBe(false);
    fireEvent.click(save());

    await waitFor(() => expect(posts).toEqual([{ url: "/admin/point_settings", body: { make_account: 20, new_user: 5 } }]));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("تم حفظ إعدادات النقاط"));
    // the form now starts from what was saved
    await waitFor(() => expect(save().disabled).toBe(true));
    expect(field("نقاط إنشاء حساب").value).toBe("20");
  });

  it("refuses empty, negative and fractional values", async () => {
    backend(ITEM);
    renderPage();
    await waitFor(() => expect(field("نقاط مستخدم جديد").value).toBe("5"));
    for (const bad of ["", "-3", "2.5"]) {
      fireEvent.change(field("نقاط مستخدم جديد"), { target: { value: bad } });
      fireEvent.blur(field("نقاط مستخدم جديد"));
      expect(screen.getByText("أدخل عدداً صحيحاً (0 أو أكثر)")).toBeTruthy();
      expect(save().disabled).toBe(true);
    }
    fireEvent.change(field("نقاط مستخدم جديد"), { target: { value: "0" } });
    expect(screen.queryByText("أدخل عدداً صحيحاً (0 أو أكثر)")).toBeNull();
    expect(save().disabled).toBe(false);
    expect(posts).toHaveLength(0);
  });

  it("doesn't count a leading zero as a change", async () => {
    backend(ITEM);
    renderPage();
    await waitFor(() => expect(field("نقاط إنشاء حساب").value).toBe("10"));
    fireEvent.change(field("نقاط إنشاء حساب"), { target: { value: "010" } });
    expect(save().disabled).toBe(true);
  });

  it("starts empty before the first save, and saves the first values", async () => {
    backend(null);
    renderPage();
    expect(await screen.findByText("لم تُحفظ إعدادات النقاط بعد.")).toBeTruthy();
    expect(field("نقاط إنشاء حساب").value).toBe("");
    fireEvent.change(field("نقاط إنشاء حساب"), { target: { value: "10" } });
    expect(save().disabled).toBe(true); // the other field is still empty
    fireEvent.change(field("نقاط مستخدم جديد"), { target: { value: "5" } });
    fireEvent.click(save());
    await waitFor(() => expect(posts.map((p) => p.body)).toEqual([{ make_account: 10, new_user: 5 }]));
  });
});
