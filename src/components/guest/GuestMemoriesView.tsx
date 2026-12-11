"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Camera, Upload } from "lucide-react";
import { api } from "@/lib/axios";
import { ENV } from "@/constants/env";
import { useFileUpload } from "@/hooks/useFileUpload";
import type { MemoryItem } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { resolveMediaUrl } from "@/utils/helpers";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

interface MemoriesApiPayload {
  memories?: MemoryItem[];
  data?: MemoryItem[];
  event_user_id?: number;
  custom_user_id?: number | string;
}

interface GuestMemoriesViewProps {
  eventCode: string;
  isCustom?: boolean;
}

export const GuestMemoriesView: React.FC<GuestMemoriesViewProps> = ({
  eventCode,
  isCustom = false,
}) => {
  const [caption, setCaption] = useState("");
  const [uploading, setUploading] = useState(false);
  const { file, previewUrl, selectFile, clearFile } = useFileUpload({
    maxSizeMB: 15,
    acceptedMimePrefixes: ["image/", "video/"],
  });

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["guest-memories", eventCode, isCustom],
    queryFn: async () => {
      const endpoint = isCustom
        ? `/api/user/memories/custom_memories/${eventCode}`
        : `/api/user/memories/event_code_memory/${eventCode}`;
      const res = await api.get<MemoriesApiPayload>(endpoint);
      return res.data;
    },
  });

  const memories = data?.memories ?? data?.data ?? [];
  const eventUserId = data?.event_user_id ?? eventCode;

  const handleUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!file || uploading) return;

    setUploading(true);
    try {
      const fd = new FormData();
      if (isCustom) {
        fd.append("images[0]", file);
        fd.append("custom_user_id", String(data?.custom_user_id ?? ""));
      } else {
        fd.append("images[]", file);
        fd.append("event_user_id", String(eventUserId));
        fd.append("text", caption.trim());
      }

      const endpoint = isCustom
        ? "/api/user/memories/send_custom_memories"
        : "/api/user/memories/send_memories";

      await api.post(endpoint, fd);
      toast.success("تم رفع الذكرى بنجاح");
      clearFile();
      setCaption("");
      void refetch();
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setUploading(false);
    }
  };

  if (isLoading) return <LoadingSpinner fullScreen text="جاري تحميل الذكريات..." />;
  if (isError) return <ErrorFallback error={error} onRetry={() => void refetch()} />;

  return (
    <div className="min-h-screen bg-[#f6f8f7] py-10 px-4" dir="rtl">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
          <h1 className="text-2xl font-black text-gray-800 mb-4 flex items-center gap-2">
            <Camera className="w-6 h-6 text-[#52716b]" />
            ألبوم ذكريات المناسبة
          </h1>

          <form onSubmit={handleUpload} className="space-y-4">
            <label className="flex items-center justify-center gap-2 p-4 rounded-xl border-2 border-dashed border-gray-300 cursor-pointer hover:border-[#52716b]">
              <Upload className="w-5 h-5 text-[#52716b]" />
              <span className="text-sm font-medium text-gray-600">
                {file ? file.name : "اختر صورة أو فيديو للمشاركة"}
              </span>
              <input
                type="file"
                accept="image/*,video/*"
                className="hidden"
                onChange={(e) => selectFile(e.target.files?.[0] ?? null)}
              />
            </label>

            {previewUrl && (
              <img
                src={previewUrl}
                alt="Preview"
                className="max-h-52 rounded-xl object-contain mx-auto border"
              />
            )}

            <div className="flex gap-3">
              {!isCustom && (
              <input
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="تعليق مختصر (اختياري)"
                className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-sm"
              />
              )}
              <Button
                type="submit"
                disabled={!file}
                isLoading={uploading}
                className="bg-[#52716b] hover:bg-[#3f5752]"
              >
                مشاركة
              </Button>
            </div>
          </form>
        </div>

        {memories.length === 0 ? (
          <EmptyState title="لا توجد ذكريات بعد" description="كن أول من يشارك لحظة جميلة!" />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {memories.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100"
              >
                <img
                  src={resolveMediaUrl(item.file, ENV.API_BASE_URL)}
                  alt={item.caption || "Memory"}
                  className="w-full h-64 object-cover"
                />
                {item.caption && (
                  <p className="p-3 text-sm text-gray-700 font-medium">{item.caption}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
