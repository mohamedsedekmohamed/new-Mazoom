"use client";

import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { MessageSquare, Phone, PhoneOff, Send, Video } from "lucide-react";
import { ENV } from "@/constants/env";
import { MEDIA_KEYS, mediaService } from "@/services/media.service";
import type { CallSessionPayload, CallType, ChatConversation } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { cn, resolveMediaUrl } from "@/utils/helpers";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

export const EventChatAndCallTab: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedUser, setSelectedUser] = useState<ChatConversation | null>(null);
  const [messageText, setMessageText] = useState("");
  const [activeCall, setActiveCall] = useState<CallSessionPayload | null>(null);

  const conversationsQuery = useQuery({
    queryKey: MEDIA_KEYS.conversations,
    queryFn: mediaService.getConversations,
  });

  const messagesQuery = useQuery({
    queryKey: MEDIA_KEYS.messages(selectedUser?.user_id ?? ""),
    queryFn: () => mediaService.getMessages(selectedUser!.user_id),
    enabled: Boolean(selectedUser?.user_id),
  });

  useEffect(() => {
    if (selectedUser?.user_id) {
      void mediaService.markAllRead(selectedUser.user_id).catch(() => undefined);
    }
  }, [selectedUser?.user_id]);

  // Clean up any active Agora call if component unmounts
  useEffect(() => {
    return () => {
      if (activeCall?.call_id) {
        void mediaService.endCall(activeCall.call_id).catch(() => undefined);
      }
    };
  }, [activeCall?.call_id]);

  const sendMutation = useMutation({
    mutationFn: async () => {
      if (!selectedUser) throw new Error("No user selected");
      const fd = new FormData();
      fd.append("user_id", String(selectedUser.user_id));
      fd.append("message", messageText.trim());
      fd.append("type", "text");
      return mediaService.sendMessage(fd);
    },
    onSuccess: () => {
      setMessageText("");
      if (selectedUser) {
        void queryClient.invalidateQueries({
          queryKey: MEDIA_KEYS.messages(selectedUser.user_id),
        });
      }
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const startCallMutation = useMutation({
    mutationFn: ({ userId, type }: { userId: number; type: CallType }) =>
      mediaService.startCall(userId, type),
    onSuccess: (payload) => {
      setActiveCall(payload);
      toast.success(`بدء مكالمة ${payload.call_type === "video" ? "فيديو" : "صوتية"}`);
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const endCallMutation = useMutation({
    mutationFn: (callId: number | string) => mediaService.endCall(callId),
    onSuccess: () => {
      setActiveCall(null);
      toast.success("تم إنهاء المكالمة");
    },
  });

  if (conversationsQuery.isLoading) {
    return <LoadingSpinner text="جاري تحميل المحادثات..." />;
  }
  if (conversationsQuery.isError) {
    return (
      <ErrorFallback
        error={conversationsQuery.error}
        onRetry={() => void conversationsQuery.refetch()}
      />
    );
  }

  const conversations = conversationsQuery.data ?? [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 min-h-[520px]">
      {/* Conversations List */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden flex flex-col">
        <div className="p-4 border-b border-slate-100 dark:border-slate-700 font-bold text-sm text-slate-800 dark:text-white">
          المحادثات ({conversations.length})
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700/50">
          {conversations.length === 0 ? (
            <EmptyState
              icon={<MessageSquare className="w-7 h-7" />}
              title="لا توجد محادثات"
            />
          ) : (
            conversations.map((conv) => (
              <button
                key={conv.user_id}
                type="button"
                onClick={() => setSelectedUser(conv)}
                className={cn(
                  "w-full p-3.5 text-start hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors cursor-pointer",
                  selectedUser?.user_id === conv.user_id && "bg-primary/10"
                )}
              >
                <p className="font-bold text-sm text-slate-800 dark:text-white truncate">
                  {conv.name}
                </p>
                <p className="text-xs text-slate-400 truncate mt-0.5">
                  {conv.last_message || conv.mobile || ""}
                </p>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Active Chat Panel */}
      <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 flex flex-col overflow-hidden">
        {!selectedUser ? (
          <div className="my-auto">
            <EmptyState
              icon={<MessageSquare className="w-8 h-8" />}
              title="اختر محادثة للبدء"
            />
          </div>
        ) : (
          <>
            <div className="p-4 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-sm text-slate-800 dark:text-white">
                  {selectedUser.name}
                </h3>
                {selectedUser.mobile && (
                  <p className="text-xs text-slate-400">{selectedUser.mobile}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                {activeCall ? (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() =>
                      activeCall.call_id && endCallMutation.mutate(activeCall.call_id)
                    }
                    leftIcon={<PhoneOff className="w-4 h-4" />}
                  >
                    إنهاء المكالمة
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      isLoading={startCallMutation.isPending}
                      onClick={() =>
                        startCallMutation.mutate({
                          userId: selectedUser.user_id,
                          type: "voice",
                        })
                      }
                      leftIcon={<Phone className="w-4 h-4 text-emerald-600" />}
                    >
                      صوتية
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      isLoading={startCallMutation.isPending}
                      onClick={() =>
                        startCallMutation.mutate({
                          userId: selectedUser.user_id,
                          type: "video",
                        })
                      }
                      leftIcon={<Video className="w-4 h-4 text-primary" />}
                    >
                      فيديو
                    </Button>
                  </>
                )}
              </div>
            </div>

            {activeCall && (
              <div className="px-4 py-2 bg-emerald-50 dark:bg-emerald-900/20 border-b border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                مكالمة نشطة على قناة: {activeCall.channel_name} (App ID:{" "}
                {activeCall.app_id || ENV.AGORA_APP_ID || "Dynamic"})
              </div>
            )}

            <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[380px]">
              {messagesQuery.isLoading ? (
                <LoadingSpinner text="جاري تحميل الرسائل..." />
              ) : (
                (messagesQuery.data ?? []).map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      "max-w-[75%] rounded-2xl px-4 py-2.5 text-sm",
                      msg.sender_type === "admin"
                        ? "bg-primary text-white mr-auto"
                        : "bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 ml-auto"
                    )}
                  >
                    {msg.file && (
                      <img
                        src={resolveMediaUrl(msg.file, ENV.API_BASE_URL)}
                        alt="Media"
                        className="max-h-40 rounded-lg mb-1.5 object-cover"
                      />
                    )}
                    {msg.message && <p>{msg.message}</p>}
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!messageText.trim() || sendMutation.isPending) return;
                sendMutation.mutate();
              }}
              className="p-3 border-t border-slate-100 dark:border-slate-700 flex items-center gap-2"
            >
              <input
                type="text"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="اكتب رسالتك..."
                className="flex-1 px-4 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 ring-primary"
              />
              <Button
                type="submit"
                isLoading={sendMutation.isPending}
                leftIcon={<Send className="w-4 h-4" />}
              >
                إرسال
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
