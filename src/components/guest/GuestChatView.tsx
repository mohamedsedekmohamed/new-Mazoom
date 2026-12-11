"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { ImagePlus, Send, X } from "lucide-react";
import { api } from "@/lib/axios";
import { ENV } from "@/constants/env";
import { useFileUpload } from "@/hooks/useFileUpload";
import { parseApiError } from "@/utils/apiError";
import { resolveMediaUrl } from "@/utils/helpers";
import { Button } from "@/components/ui/Button";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

interface GuestChatMessage {
  id: number | string;
  msg?: string | null;
  message?: string | null;
  file?: string | null;
  sender_type?: string;
  voice?: string | null;
  created_at?: string;
}

interface GuestChatApiPayload {
  chat?: GuestChatMessage[];
  messages?: GuestChatMessage[];
  data?: GuestChatMessage[];
  event_user_id?: number;
}

interface GuestChatViewProps {
  eventCode: string;
  isCustom?: boolean;
}

export const GuestChatView: React.FC<GuestChatViewProps> = ({
  eventCode,
  isCustom = false,
}) => {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const { file, previewUrl, selectFile, clearFile } = useFileUpload({
    maxSizeMB: 10,
    acceptedMimePrefixes: ["image/"],
  });

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["guest-chat", eventCode, isCustom],
    queryFn: async () => {
      const endpoint = isCustom
        ? `/api/user/chat/custom_msgs/${eventCode}`
        : `/api/user/chat/event_code_msgs/${eventCode}`;
      const res = await api.get<GuestChatApiPayload>(endpoint);
      return res.data;
    },
  });

  const messages = (data?.chat ?? data?.messages ?? data?.data ?? []).filter(
    (m) => !m.voice
  );
  const eventUserId = data?.event_user_id ?? eventCode;

  const handleSend = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if ((!text.trim() && !(isCustom && file)) || sending) return;

    setSending(true);
    try {
      const endpoint = isCustom
        ? "/api/user/chat/event_user_send_custom_msg"
        : "/api/user/chat/event_user_send_event_msg";

      const fd = new FormData();
      if (isCustom) {
        fd.append("custom_user_id", eventCode);
        if (text.trim()) fd.append("msg", text.trim());
        if (file) fd.append("image", file);
      } else {
        fd.append("event_user_id", String(eventUserId));
        fd.append("msg", text.trim());
      }

      await api.post(endpoint, fd);
      setText("");
      clearFile();
      void refetch();
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setSending(false);
    }
  };

  if (isLoading) return <LoadingSpinner fullScreen text="جاري تحميل المحادثة..." />;
  if (isError) return <ErrorFallback error={error} onRetry={() => void refetch()} />;

  return (
    <div className="min-h-screen bg-[#f6f8f7] py-8 px-4 flex flex-col" dir="rtl">
      <div className="max-w-2xl w-full mx-auto bg-white rounded-3xl shadow-md border border-gray-100 flex flex-col flex-1 overflow-hidden">
        <div className="p-4 border-b border-gray-100 bg-[#162d2c] text-white font-bold">
          محادثة الحفل
        </div>

        <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[65vh]">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`max-w-[80%] rounded-2xl p-3 text-sm ${
                msg.sender_type === "admin"
                  ? "bg-gray-100 text-gray-800 mr-auto"
                  : "bg-[#52716b] text-white ml-auto"
              }`}
            >
              {msg.file && (
                <img
                  src={resolveMediaUrl(msg.file, ENV.API_BASE_URL)}
                  alt="Attachment"
                  className="max-h-48 rounded-xl mb-2 object-cover"
                />
              )}
              {(msg.msg || msg.message) && <p>{msg.msg || msg.message}</p>}
            </div>
          ))}
        </div>

        {previewUrl && (
          <div className="px-4 py-2 border-t border-gray-100 flex items-center gap-3 bg-gray-50">
            <img src={previewUrl} alt="Selected" className="w-14 h-14 rounded-lg object-cover" />
            <button
              type="button"
              onClick={clearFile}
              className="text-red-500 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <X className="w-4 h-4" /> إزالة
            </button>
          </div>
        )}

        <form onSubmit={handleSend} className="p-3 border-t border-gray-100 flex items-center gap-2">
          {isCustom && (
            <label className="p-2.5 rounded-xl bg-gray-100 text-gray-600 hover:bg-gray-200 cursor-pointer">
              <ImagePlus className="w-5 h-5" />
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => selectFile(e.target.files?.[0] ?? null)}
              />
            </label>
          )}
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="اكتب رسالتك..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#52716b]"
          />
          <Button
            type="submit"
            isLoading={sending}
            className="bg-[#52716b] hover:bg-[#3f5752]"
            leftIcon={<Send className="w-4 h-4" />}
          >
            إرسال
          </Button>
        </form>
      </div>
    </div>
  );
};
