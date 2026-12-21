"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Aperture, ArrowRight, Calendar, Camera, Clock, Copy, ExternalLink, ImagePlus, MapPin, Upload, X } from "lucide-react";
import { ENV } from "@/constants/env";
import {
  GUEST_PAGE_KEYS,
  eventImageUrl,
  guestPagesService,
  isQrUuid,
  memoryImageUrl,
  translateGuestApiError,
} from "@/services/guestPages.service";
import { parseApiError } from "@/utils/apiError";
import { resolveMediaUrl } from "@/utils/helpers";
import { formatGuestDay, formatGuestTime } from "@/components/guest/guestFormat";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

interface GuestMemoriesViewProps {
  /** The guest's code from the invitation link, or a QR uu_id */
  eventCode: string;
  isCustom?: boolean;
}

const MAX_IMAGE_MB = 15;

export const GuestMemoriesView: React.FC<GuestMemoriesViewProps> = ({ eventCode, isCustom = false }) => {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: GUEST_PAGE_KEYS.memories(eventCode, isCustom),
    queryFn: () => guestPagesService.getMemories(eventCode, isCustom),
  });

  const memories = data?.memories ?? [];
  const event = data?.event;
  const uploaderId = isCustom ? data?.custom_user_id : data?.event_user_id;

  // Previews for the picked photos, released when the selection changes
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  const addFiles = (list: FileList | null) => {
    const picked = Array.from(list ?? []);
    const images = picked.filter((f) => f.type.startsWith("image/"));
    const fitting = images.filter((f) => f.size <= MAX_IMAGE_MB * 1024 * 1024);
    if (images.length < picked.length) toast.error("يمكن مشاركة الصور فقط");
    if (fitting.length < images.length) toast.error(`بعض الصور أكبر من ${MAX_IMAGE_MB} MB ولم تُضف`);
    if (fitting.length) setFiles((prev) => [...prev, ...fitting]);
  };

  const upload = useMutation({
    mutationFn: (images: File[]) => guestPagesService.sendMemories({ isCustom, userId: uploaderId ?? "", images }),
    onSuccess: (_d, images) => {
      toast.success(images.length > 1 ? `تمت مشاركة ${images.length} صور` : "تمت مشاركة الصورة");
      setFiles([]);
      void refetch();
    },
    onError: (err) => toast.error(translateGuestApiError(parseApiError(err, "تعذر رفع الصور").message)),
  });

  const submit = () => {
    if (!files.length || upload.isPending) return;
    if (uploaderId === undefined || uploaderId === null || uploaderId === "") {
      toast.error("تعذر تحديد بيانات المدعو، أعد فتح رابط الدعوة");
      return;
    }
    upload.mutate(files);
  };

  const copyLink = (url: string) => {
    navigator.clipboard
      .writeText(url)
      .then(() => toast.success("تم نسخ رابط الصورة"))
      .catch(() => toast.error("تعذر نسخ الرابط"));
  };

  if (isLoading) return <LoadingSpinner fullScreen text="جاري تحميل الذكريات..." />;
  if (isError) return <ErrorFallback error={error} onRetry={() => void refetch()} />;

  const cover = eventImageUrl(event);
  // Event memories opened with the guest code link back to the invitation. Private invitations open them with the
  // uu_id from their invitation page, so they go back to it; a QR scan (event uu_id) has no page to go back to.
  const backHref = !isCustom && !isQrUuid(eventCode) ? `/event-login/${eventCode}` : null;
  const canGoBack = isCustom;

  return (
    <div className="min-h-screen bg-[#f6f8f7] py-8 px-4" dir="rtl">
      <div className="max-w-5xl mx-auto space-y-6">
        {backHref ? (
          <Link href={backHref} className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 bg-white px-4 py-2 rounded-xl border border-gray-100">
            <ArrowRight className="w-4 h-4" /> رجوع للدعوة
          </Link>
        ) : canGoBack ? (
          <button type="button" onClick={() => router.back()} className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 bg-white px-4 py-2 rounded-xl border border-gray-100 cursor-pointer">
            <ArrowRight className="w-4 h-4" /> رجوع للدعوة
          </button>
        ) : null}

        <section className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 text-center">
          <div className="w-20 h-20 rounded-full overflow-hidden bg-gray-100 mx-auto mb-3 flex items-center justify-center">
            {cover ? <img src={cover} alt="" className="w-full h-full object-cover" /> : <Aperture className="w-9 h-9 text-gray-400" />}
          </div>
          <h1 className="text-2xl font-black text-[#162d2c]">{event?.title || event?.name || "ذكريات المناسبة"}</h1>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-sm text-gray-600">
            {event?.date && (
              <span className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-gray-400" /> {event.date}
              </span>
            )}
            {event?.time && (
              <span className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-gray-400" /> {formatGuestTime(event.time)}
              </span>
            )}
            {event?.address && (
              <span className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-gray-400" /> {event.address}
              </span>
            )}
          </div>
        </section>

        <section className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 space-y-4">
          <h2 className="font-bold text-[#162d2c] flex items-center gap-2">
            <Camera className="w-5 h-5 text-[#52716b]" /> شارك صورك من المناسبة
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col items-center gap-2 p-5 rounded-2xl border-2 border-dashed border-gray-200 hover:border-[#52716b] cursor-pointer text-sm font-bold text-gray-700">
              <Camera className="w-6 h-6 text-[#52716b]" /> التقاط صورة
              {/* capture opens the back camera on phones */}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  addFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
            <label className="flex flex-col items-center gap-2 p-5 rounded-2xl border-2 border-dashed border-gray-200 hover:border-[#52716b] cursor-pointer text-sm font-bold text-gray-700">
              <ImagePlus className="w-6 h-6 text-[#52716b]" /> من معرض الصور
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  addFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
          </div>

          {files.length > 0 && (
            <>
              <p className="text-sm font-bold text-gray-700">الصور المختارة ({files.length})</p>
              <div className="flex gap-3 overflow-x-auto pb-1">
                {previews.map((url, i) => (
                  <div key={url} className="relative shrink-0 w-20 h-20 rounded-xl overflow-hidden border">
                    <img src={url} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      aria-label="إزالة الصورة"
                      onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                      className="absolute top-1 right-1 w-6 h-6 rounded-md bg-white/90 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-3">
                <Button
                  type="button"
                  onClick={submit}
                  isLoading={upload.isPending}
                  leftIcon={<Upload className="w-4 h-4" />}
                  className="bg-[#52716b] hover:bg-[#3f5752]"
                >
                  {files.length > 1 ? `مشاركة ${files.length} صور` : "مشاركة الصورة"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setFiles([])} disabled={upload.isPending}>
                  إلغاء
                </Button>
              </div>
            </>
          )}
        </section>

        {memories.length === 0 ? (
          <EmptyState title="لا توجد ذكريات بعد" description="التقط صورة الآن وكن أول من يشارك لحظاته هنا" />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {memories.map((item) => {
              const url = resolveMediaUrl(memoryImageUrl(item), ENV.API_BASE_URL);
              return (
                <div key={item.id} className="group relative bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm">
                  <div className="aspect-[4/5]">
                    {url ? <img src={url} alt="ذكرى من المناسبة" loading="lazy" className="w-full h-full object-cover" /> : null}
                  </div>
                  {url && (
                    <div className="absolute top-2 left-2 flex gap-1.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="فتح الصورة"
                        className="w-8 h-8 rounded-lg bg-white/90 flex items-center justify-center text-gray-700 shadow-sm"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        title="نسخ رابط الصورة"
                        onClick={() => copyLink(url)}
                        className="w-8 h-8 rounded-lg bg-white/90 flex items-center justify-center text-gray-700 shadow-sm cursor-pointer"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                  {(item.date || item.time) && (
                    <p className="px-3 py-2 text-[11px] text-gray-500">
                      {[formatGuestDay(item.date), formatGuestTime(item.time)].filter(Boolean).join(" · ")}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
