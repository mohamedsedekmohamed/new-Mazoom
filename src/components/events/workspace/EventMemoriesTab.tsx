"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Camera, ChevronLeft, ChevronRight } from "lucide-react";
import { ENV } from "@/constants/env";
import { MEDIA_KEYS, mediaService } from "@/services/media.service";
import { resolveMediaUrl } from "@/utils/helpers";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

export const EventMemoriesTab: React.FC<{ eventId: string; isCustom?: boolean }> = ({
  eventId,
  isCustom = false,
}) => {
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: MEDIA_KEYS.memories(eventId, isCustom, page),
    queryFn: () => mediaService.getAdminEventMemories(eventId, page, isCustom),
  });

  if (isLoading) return <LoadingSpinner text="جاري تحميل الذكريات..." />;
  if (isError) return <ErrorFallback error={error} onRetry={() => void refetch()} />;

  const memories = data?.data ?? [];
  const meta = data?.meta;

  if (memories.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700">
        <EmptyState
          icon={<Camera className="w-8 h-8" />}
          title="لا توجد صور أو ذكريات مرفوعة بعد"
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {memories.map((item) => {
          const rawUrl = item.image ?? item.image_url ?? item.file;
          const label = item.name || item.user?.name || item.user_name || item.caption;
          return (
            <div
              key={item.id}
              className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden shadow-sm"
            >
              <img
                src={resolveMediaUrl(rawUrl, ENV.API_BASE_URL)}
                alt={label || "Memory"}
                className="w-full h-56 object-cover"
              />
              {label && (
                <p className="p-3 text-xs text-slate-600 dark:text-slate-300 font-medium">
                  {label}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {meta && meta.last_page > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            leftIcon={<ChevronRight className="w-4 h-4" />}
          >
            السابق
          </Button>
          <span className="text-xs font-semibold text-slate-500">
            {meta.current_page} / {meta.last_page}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= meta.last_page}
            onClick={() => setPage((p) => p + 1)}
            rightIcon={<ChevronLeft className="w-4 h-4" />}
          >
            التالي
          </Button>
        </div>
      )}
    </div>
  );
};
