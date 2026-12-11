"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Camera, LogIn, LogOut, MapPin } from "lucide-react";
import { useObjectUrl } from "@/hooks/useObjectUrl";
import { adminService } from "@/services/admin.service";
import { parseApiError } from "@/utils/apiError";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Input";
import { RoleGuard } from "@/components/dashboard/RoleGuard";

export default function EmployeeAttendancePage() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedAttendanceId, setSelectedAttendanceId] = useState("");

  const previewUrl = useObjectUrl(photoBlob);

  const attendanceListQuery = useQuery({
    queryKey: ["employee-attendance", "list"],
    queryFn: adminService.employeeAttendance.getList,
  });

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      toast.error("تعذر فتح الكاميرا، يرجى التحقق من الأذونات");
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (blob) {
          setPhotoBlob(blob);
          streamRef.current?.getTracks().forEach((t) => t.stop());
          setCameraActive(false);
        }
      },
      "image/jpeg",
      0.85
    );
  };

  const requestLocation = () => {
    if (!navigator.geolocation) {
      toast.error("المتصفح لا يدعم تحديد الموقع");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        toast.success("تم التقاط الموقع الجغرافي");
      },
      () => {
        toast.error("يرجى تفعيل صلاحية الموقع GPS");
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const submitMutation = useMutation({
    mutationFn: async (type: "in" | "out") => {
      if (!photoBlob) throw new Error("يرجى التقاط صورة شخصية أولاً");
      if (!coords) throw new Error("يرجى تحديد الموقع الجغرافي (GPS)");

      const fd = new FormData();
      fd.append("lat", String(coords.lat));
      fd.append("lng", String(coords.lng));

      if (type === "out") {
        const activeId =
          selectedAttendanceId ||
          String(attendanceListQuery.data?.[0]?.id ?? "");
        if (!activeId) {
          throw new Error("لا يوجد سجل حضور مفتوح للانصراف منه");
        }
        fd.append("attendance_id", activeId);
        fd.append("second_image", photoBlob, "employee_departure.jpg");
        return adminService.employeeAttendance.checkOut(fd);
      }

      fd.append("image", photoBlob, "employee_capture.jpg");
      return adminService.employeeAttendance.checkIn(fd);
    },
    onSuccess: (res) => {
      toast.success(res.message || "تم تسجيل العملية بنجاح");
      setPhotoBlob(null);
      void attendanceListQuery.refetch();
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const openRecords = attendanceListQuery.data ?? [];

  return (
    <RoleGuard allowedRoles={["employee", "scan_employee"]}>
      <div className="w-full bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 shadow-sm space-y-5">
        <h1 className="text-xl font-bold text-slate-800 dark:text-white">
          تسجيل الحضور والانصراف (كاميرا + GPS)
        </h1>

        {openRecords.length > 0 && (
          <Select
            label="سجل الحضور (للانصراف)"
            value={selectedAttendanceId}
            onChange={(e) => setSelectedAttendanceId(e.target.value)}
            placeholder="تلقائي (أحدث سجل)"
            options={openRecords.map((rec) => ({
              label: `#${rec.id} ${rec.date || ""}`,
              value: rec.id,
            }))}
          />
        )}

        <div className="space-y-3">
          {cameraActive ? (
            <div className="space-y-3">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="w-full rounded-xl bg-black"
              />
              <Button
                onClick={capturePhoto}
                className="w-full"
                leftIcon={<Camera className="w-4 h-4" />}
              >
                التقاط الصورة
              </Button>
            </div>
          ) : (
            <Button
              variant="outline"
              onClick={startCamera}
              className="w-full"
              leftIcon={<Camera className="w-4 h-4" />}
            >
              {previewUrl ? "إعادة التقاط الصورة" : "فتح الكاميرا"}
            </Button>
          )}

          {previewUrl && (
            <img
              src={previewUrl}
              alt="Selfie preview"
              className="w-full max-h-64 object-cover rounded-xl border"
            />
          )}
        </div>

        <Button
          variant="outline"
          onClick={requestLocation}
          className="w-full"
          leftIcon={<MapPin className="w-4 h-4 text-primary" />}
        >
          {coords
            ? `تم التحديد: ${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`
            : "تحديد الموقع الجغرافي (GPS)"}
        </Button>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <Button
            isLoading={submitMutation.isPending}
            onClick={() => submitMutation.mutate("in")}
            leftIcon={<LogIn className="w-4 h-4" />}
          >
            تسجيل حضور
          </Button>
          <Button
            variant="danger"
            isLoading={submitMutation.isPending}
            onClick={() => submitMutation.mutate("out")}
            leftIcon={<LogOut className="w-4 h-4" />}
          >
            تسجيل انصراف
          </Button>
        </div>
      </div>
    </RoleGuard>
  );
}
