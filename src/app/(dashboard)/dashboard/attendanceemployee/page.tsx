"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Camera, ClipboardList, Loader2, LogIn, LogOut, MapPin } from "lucide-react";
import { adminService } from "@/services/admin.service";
import type { AttendanceRecord } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { cn, matchesSearchText } from "@/utils/helpers";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { Button } from "@/components/ui/Button";
import { CrudHeader } from "@/components/ui/CrudHeader";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Modal } from "@/components/ui/Modal";

/**
 * Employee's own attendance — port of legacy Pages/AttendanceEmployee/AttendanceEmployee.jsx:
 * the records table, "تسجيل حضور جديد", and "تسجيل انصراف" on a record that has no departure yet.
 * Each one opens the camera window first, then the camera; confirming takes the photo, then the location
 * (required), then sends: POST /admin/employee_attend (image, lat, lng) or
 * POST /admin/employee_departure (attendance_id, second_image, lat, lng).
 */

const PAGE_SIZE = 10;
const OPEN_LABEL = "قيد العمل 🟢";

type Mode = "checkIn" | "checkOut";

/** The legacy page's message for each geolocation failure (GeolocationPositionError codes 1–3) */
export function locationErrorMessage(code?: number): string {
  switch (code) {
    case 1:
      return "تم رفض الوصول للموقع! يرجى الضغط على علامة القفل (🔒) أعلى المتصفح والسماح بصلاحية الموقع لإتمام العملية.";
    case 2:
      return "معلومات الموقع غير متوفرة حالياً، تأكد من تشغيل الـ GPS.";
    case 3:
      return "انتهى وقت طلب الحصول على الموقع، يرجى المحاولة مرة أخرى.";
    default:
      return "حدث خطأ غير معروف أثناء جلب الموقع.";
  }
}

/** The device's real position; attendance and departure both require it */
export function getUserLocation(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("المتصفح الخاص بك لا يدعم تحديد الموقع ❌"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      (err) => reject(new Error(locationErrorMessage(err?.code))),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  });
}

const isOpenRecord = (r: AttendanceRecord) => !r.to_time;
const enteredByAdmin = (v: unknown) => v === true || v === "yes" || Number(v) === 1;
const stamp = (date?: string, time?: string) => (time ? `${date ?? ""} (${time})`.trim() : "");

export default function EmployeeAttendancePage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [camera, setCamera] = useState<{ open: boolean; mode: Mode; attendanceId: number | null }>({
    open: false,
    mode: "checkIn",
    attendanceId: null,
  });
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [busy, setBusy] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  // Bumped on every open/close, so a camera that starts after its window was closed is switched off at once
  const requestRef = useRef(0);

  const listQuery = useQuery({
    queryKey: ["employee-attendance", "list"],
    queryFn: adminService.employeeAttendance.getList,
  });

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };
  useEffect(() => () => stopStream(), []);

  // The <video> exists only while the window is open: connect the camera whenever both are there
  const attachVideo = useCallback((el: HTMLVideoElement | null) => {
    videoRef.current = el;
    if (el && streamRef.current && el.srcObject !== streamRef.current) el.srcObject = streamRef.current;
  }, []);
  useEffect(() => {
    const el = videoRef.current;
    if (el && stream && el.srcObject !== stream) el.srcObject = stream;
  }, [stream]);

  const closeCamera = () => {
    requestRef.current += 1;
    stopStream();
    setStream(null);
    setCameraReady(false);
    setCamera((c) => ({ ...c, open: false, attendanceId: null }));
  };

  /** Like the legacy page: open the window first, then ask for the front camera */
  const openCamera = async (mode: Mode, attendanceId: number | null = null) => {
    const request = (requestRef.current += 1);
    stopStream();
    setStream(null);
    setCameraReady(false);
    setCamera({ open: true, mode, attendanceId });
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("no camera API");
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      if (request !== requestRef.current) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = s;
      setStream(s);
    } catch {
      if (request !== requestRef.current) return;
      toast.error("فشل في الوصول إلى الكاميرا، يرجى التحقق من الصلاحيات");
      closeCamera();
    }
  };

  const captureAndSubmit = async () => {
    const video = videoRef.current;
    // No picture yet: never send an empty (black) photo
    if (!video || !video.videoWidth || !video.videoHeight) {
      toast.error("الكاميرا لم تبدأ بعد، انتظر لحظة ثم حاول مرة أخرى");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob) {
      toast.error("حدث خطأ أثناء التقاط الصورة");
      return;
    }
    const image = new File([blob], "employee_capture.jpg", { type: "image/jpeg" });

    const isCheckOut = camera.mode === "checkOut";
    const toastId = toast.loading(isCheckOut ? "جاري تحديد الموقع وتسجيل الانصراف..." : "جاري تحديد الموقع وتسجيل الحضور...");
    setBusy(true);
    try {
      let location: { lat: number; lng: number };
      try {
        location = await getUserLocation();
      } catch (locErr) {
        toast.error((locErr as Error).message, { id: toastId });
        return;
      }

      const fd = new FormData();
      fd.append("lat", String(location.lat));
      fd.append("lng", String(location.lng));
      if (isCheckOut) {
        fd.append("attendance_id", String(camera.attendanceId ?? ""));
        fd.append("second_image", image);
        await adminService.employeeAttendance.checkOut(fd);
        toast.success("تم تسجيل انصراف الموظف بنجاح 🔴", { id: toastId });
      } else {
        fd.append("image", image);
        await adminService.employeeAttendance.checkIn(fd);
        toast.success("تم تسجيل حضور الموظف بنجاح 🟢", { id: toastId });
      }
      closeCamera();
      void listQuery.refetch();
    } catch (err) {
      toast.error(parseApiError(err, isCheckOut ? "فشل في تسجيل الانصراف" : "فشل في تسجيل الحضور").message, { id: toastId });
    } finally {
      setBusy(false);
    }
  };

  // Search and pages on this side, as the legacy page did
  const records = useMemo(() => listQuery.data ?? [], [listQuery.data]);
  const filtered = useMemo(() => {
    const q = search.trim();
    if (!q) return records;
    return records.filter((r) => matchesSearchText(r.user?.name ?? "", q) || (r.user?.mobile ?? "").includes(q));
  }, [records, search]);
  const lastPage = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, lastPage);
  const rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const columns: ColumnDef<AttendanceRecord>[] = [
    { header: "وقت الحضور", render: (r) => <span className="tabular-nums">{stamp(r.from_date, r.from_time) || "-"}</span> },
    {
      header: "وقت الانصراف",
      render: (r) =>
        isOpenRecord(r) ? (
          <span className="font-semibold text-emerald-600">{OPEN_LABEL}</span>
        ) : (
          <span className="tabular-nums">{stamp(r.to_date, r.to_time)}</span>
        ),
    },
    { header: "نوع الإدخال", render: (r) => (enteredByAdmin(r.by_admin) ? "بواسطة الآدمن" : "تلقائي") },
    { header: "تاريخ السجل", render: (r) => <span className="tabular-nums">{r.created_at?.split("T")[0] || "-"}</span> },
    {
      header: "الإجراءات",
      render: (r) => (
        <Button
          size="sm"
          variant={isOpenRecord(r) ? "danger" : "secondary"}
          disabled={!isOpenRecord(r) || busy}
          leftIcon={<LogOut className="w-4 h-4" />}
          onClick={() => void openCamera("checkOut", r.id)}
        >
          تسجيل انصراف
        </Button>
      ),
    },
  ];

  const isCheckOut = camera.mode === "checkOut";

  return (
    <RoleGuard allowedRoles={["employee", "scan_employee"]}>
      <div className="w-full space-y-5">
        <CrudHeader
          title="دفتر حضور وانصراف الموظفين"
          subtitle="إدارة ومراقبة مواعيد عمل الموظفين والخدمة"
          icon={<ClipboardList className="w-6 h-6" />}
          totalCount={filtered.length}
          search={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          onRefresh={() => void listQuery.refetch()}
          extraActions={
            <Button disabled={busy} leftIcon={<LogIn className="w-4 h-4" />} onClick={() => void openCamera("checkIn")}>
              تسجيل حضور جديد
            </Button>
          }
        />

        {listQuery.isError ? (
          <ErrorFallback error={listQuery.error} onRetry={() => void listQuery.refetch()} />
        ) : (
          <DataTable
            data={rows}
            columns={columns}
            keyExtractor={(r) => r.id}
            isLoading={listQuery.isLoading}
            meta={{ current_page: currentPage, last_page: lastPage, per_page: PAGE_SIZE, total: filtered.length }}
            onPageChange={setPage}
            emptyTitle="لا توجد سجلات حضور بعد"
            emptyDescription="اضغط «تسجيل حضور جديد» لتسجيل أول حضور."
          />
        )}

        <Modal
          isOpen={camera.open}
          onClose={() => {
            if (!busy) closeCamera();
          }}
          title={isCheckOut ? "التقاط صورة الانصراف وتحديد الموقع" : "التحقق من الهوية والتقاط الصورة"}
          maxWidthClass="max-w-lg"
        >
          <div className="space-y-4 text-center">
            <p className="text-xs text-slate-400">سيتم طلب صلاحية الموقع لالتقاط إحداثياتك الحالية بدقة لإتمام العملية</p>
            <div
              className={cn(
                "relative overflow-hidden rounded-xl border-2 border-dashed bg-slate-900 aspect-video",
                isCheckOut ? "border-red-200" : "border-slate-200 dark:border-slate-600"
              )}
            >
              {/* Mirrored like a selfie; the photo itself is taken unmirrored, as before */}
              <video
                ref={attachVideo}
                autoPlay
                playsInline
                muted
                aria-label="معاينة الكاميرا"
                onLoadedMetadata={(e) => setCameraReady(e.currentTarget.videoWidth > 0)}
                onPlaying={(e) => setCameraReady(e.currentTarget.videoWidth > 0)}
                className="h-full w-full object-cover -scale-x-100"
              />
              {!cameraReady && (
                <div className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-white/80">
                  <Loader2 className="h-4 w-4 animate-spin" /> جاري تشغيل الكاميرا...
                </div>
              )}
            </div>
            <div className="flex gap-3 pt-1">
              <Button variant="secondary" className="flex-1" disabled={busy} onClick={closeCamera}>
                إلغاء
              </Button>
              <Button
                variant={isCheckOut ? "danger" : "primary"}
                className="flex-1"
                isLoading={busy}
                disabled={!cameraReady}
                leftIcon={isCheckOut ? <MapPin className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
                onClick={() => void captureAndSubmit()}
              >
                {isCheckOut ? "تأكيد الانصراف" : "التقاط وتأكيد الحضور"}
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </RoleGuard>
  );
}
