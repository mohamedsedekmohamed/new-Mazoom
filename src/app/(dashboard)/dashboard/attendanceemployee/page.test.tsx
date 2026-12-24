import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { InternalAxiosRequestConfig } from "axios";

vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ isHydrated: true, isAuthenticated: true, role: "employee" }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }) }));
vi.mock("react-hot-toast", () => ({
  default: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn(), loading: vi.fn(() => "t1") }),
}));

import toast from "react-hot-toast";
import { api } from "@/lib/axios";
import { adminService } from "@/services/admin.service";
import { LocaleProvider } from "@/context/LocaleContext";
import EmployeeAttendancePage from "@/app/(dashboard)/dashboard/attendanceemployee/page";

// GET /admin/attendance_list returns a paginator under `items`, as the legacy page read it
const OPEN = { id: 31, from_date: "2026-12-24", from_time: "09:02", to_date: null, to_time: null, by_admin: 0, created_at: "2026-12-24T07:02:00.000000Z" };
const CLOSED = { id: 30, from_date: "2026-12-23", from_time: "09:10", to_date: "2026-12-23", to_time: "17:05", by_admin: 1, created_at: "2026-12-23T07:10:00.000000Z" };

let gets = 0;
const posts: { url: string; body: FormData }[] = [];
let postError: { status: number; data: unknown } | null = null;
const originalAdapter = api.defaults.adapter;

function backend(list: unknown) {
  api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    const res = (data: unknown, status = 200) => ({ data, status, statusText: "", headers: {}, config });
    if (config.method === "post") {
      posts.push({ url: config.url!, body: config.data as FormData });
      if (postError) {
        const err = Object.assign(new Error("Request failed"), {
          isAxiosError: true,
          config,
          response: res(postError.data, postError.status),
        });
        throw err;
      }
      return res({ message: "ok" });
    }
    gets += 1;
    return res(list);
  };
}

// --- camera, video, canvas and location doubles ---
type FakeTrack = { stop: ReturnType<typeof vi.fn> };
const makeStream = () => {
  const track: FakeTrack = { stop: vi.fn() };
  return { stream: { getTracks: () => [track] } as unknown as MediaStream, track };
};
let videoSize = { w: 0, h: 0 };
const getUserMedia = vi.fn();
const getCurrentPosition = vi.fn();

beforeEach(() => {
  gets = 0;
  posts.length = 0;
  postError = null;
  videoSize = { w: 0, h: 0 };
  getUserMedia.mockReset();
  getCurrentPosition.mockReset();
  vi.mocked(toast.error).mockClear();
  vi.mocked(toast.success).mockClear();
  vi.mocked(toast.loading).mockClear();
  Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia }, configurable: true });
  Object.defineProperty(navigator, "geolocation", { value: { getCurrentPosition }, configurable: true });
  Object.defineProperty(HTMLVideoElement.prototype, "videoWidth", { get: () => videoSize.w, configurable: true });
  Object.defineProperty(HTMLVideoElement.prototype, "videoHeight", { get: () => videoSize.h, configurable: true });
  HTMLCanvasElement.prototype.getContext = vi.fn(() => ({ drawImage: vi.fn() })) as never;
  HTMLCanvasElement.prototype.toBlob = function (cb: BlobCallback) {
    cb(new Blob(["jpeg"], { type: "image/jpeg" }));
  };
  backend({ items: { data: [OPEN, CLOSED], current_page: 1, last_page: 1 } });
});
afterEach(() => {
  cleanup();
  api.defaults.adapter = originalAdapter;
});

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <LocaleProvider>
        <EmployeeAttendancePage />
      </LocaleProvider>
    </QueryClientProvider>
  );
const dialog = (title: string) => screen.getByRole("heading", { name: title }).closest('[role="dialog"]') as HTMLElement;
const row = (text: string) => screen.getByText(text).closest("tr") as HTMLElement;

/** Opens the camera window and lets the fake camera start showing a picture */
async function startCamera(open: () => void, title: string) {
  const { stream, track } = makeStream();
  getUserMedia.mockResolvedValueOnce(stream);
  open();
  const d = await waitFor(() => dialog(title));
  const confirm = within(d).getByRole("button", { name: /التقاط وتأكيد الحضور|تأكيد الانصراف/ }) as HTMLButtonElement;
  // Not ready yet: the confirm button must not send an empty photo
  expect(confirm.disabled).toBe(true);
  const video = within(d).getByLabelText("معاينة الكاميرا") as HTMLVideoElement & { srcObject: unknown };
  await waitFor(() => expect(video.srcObject).toBe(stream));
  videoSize = { w: 640, h: 480 };
  fireEvent.loadedMetadata(video);
  await waitFor(() => expect(confirm.disabled).toBe(false));
  return { d, confirm, track };
}
const allowLocation = () =>
  getCurrentPosition.mockImplementation((ok: PositionCallback) =>
    ok({ coords: { latitude: 30.0444, longitude: 31.2357 } } as GeolocationPosition)
  );

describe("employeeAttendance.getList", () => {
  it("reads the paginator's rows, a plain array, or data", async () => {
    backend({ items: { data: [OPEN] } });
    expect(await adminService.employeeAttendance.getList()).toEqual([OPEN]);
    backend({ items: [CLOSED] });
    expect(await adminService.employeeAttendance.getList()).toEqual([CLOSED]);
    backend({ data: [OPEN, CLOSED] });
    expect(await adminService.employeeAttendance.getList()).toHaveLength(2);
    backend({ items: { data: null } });
    expect(await adminService.employeeAttendance.getList()).toEqual([]);
  });
});

describe("تسجيل حضوري", () => {
  it("shows the records like the legacy table", async () => {
    renderPage();
    expect(await screen.findByText("دفتر حضور وانصراف الموظفين")).toBeTruthy();
    const open = await waitFor(() => row("قيد العمل 🟢"));
    expect(within(open).getByText("2026-12-24 (09:02)")).toBeTruthy();
    expect(within(open).getByText("تلقائي")).toBeTruthy();
    expect((within(open).getByRole("button", { name: /تسجيل انصراف/ }) as HTMLButtonElement).disabled).toBe(false);

    const closed = row("2026-12-23 (17:05)");
    expect(within(closed).getByText("بواسطة الآدمن")).toBeTruthy();
    expect(within(closed).getByText("2026-12-23")).toBeTruthy();
    expect((within(closed).getByRole("button", { name: /تسجيل انصراف/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("check-in: front camera, photo + location → employee_attend, then closes the camera and reloads the list", async () => {
    allowLocation();
    renderPage();
    await waitFor(() => row("قيد العمل 🟢"));
    const { confirm, track } = await startCamera(
      () => fireEvent.click(screen.getByRole("button", { name: /تسجيل حضور جديد/ })),
      "التحقق من الهوية والتقاط الصورة"
    );
    expect(getUserMedia).toHaveBeenCalledWith({ video: { facingMode: "user" }, audio: false });

    fireEvent.click(confirm);
    await waitFor(() => expect(posts).toHaveLength(1));
    const { url, body } = posts[0];
    expect(url).toBe("/admin/employee_attend");
    expect(body.get("lat")).toBe("30.0444");
    expect(body.get("lng")).toBe("31.2357");
    expect((body.get("image") as File).name).toBe("employee_capture.jpg");
    expect(body.has("attendance_id")).toBe(false);
    expect(getCurrentPosition.mock.calls[0][2]).toEqual({ enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("تم تسجيل حضور الموظف بنجاح 🟢", { id: "t1" }));
    expect(toast.loading).toHaveBeenCalledWith("جاري تحديد الموقع وتسجيل الحضور...");
    expect(track.stop).toHaveBeenCalled();
    await waitFor(() => expect(gets).toBe(2));
  });

  it("check-out: sends the open record's id with second_image → employee_departure", async () => {
    allowLocation();
    renderPage();
    const open = await waitFor(() => row("قيد العمل 🟢"));
    const { confirm } = await startCamera(
      () => fireEvent.click(within(open).getByRole("button", { name: /تسجيل انصراف/ })),
      "التقاط صورة الانصراف وتحديد الموقع"
    );
    fireEvent.click(confirm);
    await waitFor(() => expect(posts).toHaveLength(1));
    const { url, body } = posts[0];
    expect(url).toBe("/admin/employee_departure");
    expect(body.get("attendance_id")).toBe("31");
    expect((body.get("second_image") as File).name).toBe("employee_capture.jpg");
    expect(body.get("lat")).toBe("30.0444");
    expect(body.has("image")).toBe(false);
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("تم تسجيل انصراف الموظف بنجاح 🔴", { id: "t1" }));
  });

  it("refused location: explains how to allow it and sends nothing", async () => {
    getCurrentPosition.mockImplementation((_ok: PositionCallback, fail: PositionErrorCallback) =>
      fail({ code: 1 } as GeolocationPositionError)
    );
    renderPage();
    await waitFor(() => row("قيد العمل 🟢"));
    const { confirm, track } = await startCamera(
      () => fireEvent.click(screen.getByRole("button", { name: /تسجيل حضور جديد/ })),
      "التحقق من الهوية والتقاط الصورة"
    );
    fireEvent.click(confirm);
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("تم رفض الوصول للموقع"), { id: "t1" })
    );
    expect(posts).toHaveLength(0);
    // The window stays open so they can allow it and try again
    expect(dialog("التحقق من الهوية والتقاط الصورة")).toBeTruthy();
    expect(track.stop).not.toHaveBeenCalled();
  });

  it("server refusal: shows the backend's message", async () => {
    allowLocation();
    postError = { status: 422, data: { message: "أنت خارج نطاق مكان العمل" } };
    renderPage();
    await waitFor(() => row("قيد العمل 🟢"));
    const { confirm } = await startCamera(
      () => fireEvent.click(screen.getByRole("button", { name: /تسجيل حضور جديد/ })),
      "التحقق من الهوية والتقاط الصورة"
    );
    fireEvent.click(confirm);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("أنت خارج نطاق مكان العمل", { id: "t1" }));
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("refused camera: says so and closes the window", async () => {
    getUserMedia.mockRejectedValueOnce(new DOMException("denied", "NotAllowedError"));
    renderPage();
    await waitFor(() => row("قيد العمل 🟢"));
    fireEvent.click(screen.getByRole("button", { name: /تسجيل حضور جديد/ }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("فشل في الوصول إلى الكاميرا، يرجى التحقق من الصلاحيات")
    );
    await waitFor(() => expect(screen.queryByRole("heading", { name: "التحقق من الهوية والتقاط الصورة" })).toBeNull(), {
      timeout: 2000,
    });
  });

  it("cancel turns the camera off, also when it starts after the window was closed", async () => {
    renderPage();
    await waitFor(() => row("قيد العمل 🟢"));
    const { d, track } = await startCamera(
      () => fireEvent.click(screen.getByRole("button", { name: /تسجيل حضور جديد/ })),
      "التحقق من الهوية والتقاط الصورة"
    );
    fireEvent.click(within(d).getByRole("button", { name: "إلغاء" }));
    expect(track.stop).toHaveBeenCalled();

    // Slow camera: the window is closed before it answers
    let resolveLate!: (s: MediaStream) => void;
    getUserMedia.mockReturnValueOnce(new Promise<MediaStream>((r) => (resolveLate = r)));
    await waitFor(() => expect(screen.queryByRole("heading", { name: "التحقق من الهوية والتقاط الصورة" })).toBeNull(), {
      timeout: 2000,
    });
    fireEvent.click(screen.getByRole("button", { name: /تسجيل حضور جديد/ }));
    const d2 = await waitFor(() => dialog("التحقق من الهوية والتقاط الصورة"));
    fireEvent.click(within(d2).getByRole("button", { name: "إلغاء" }));
    const late = makeStream();
    await act(async () => resolveLate(late.stream));
    expect(late.track.stop).toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });
});
