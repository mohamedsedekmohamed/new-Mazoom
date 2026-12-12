"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { AlertCircle, Check, CheckCheck, LogOut, MessageCircle, PhoneOff, Plus, QrCode, RefreshCw, Search, Send, Smartphone } from "lucide-react";
import { ENV } from "@/constants/env";
import { WA_WEB_KEYS, waWebService, type WaMessage, type WaSendType } from "@/services/waWeb.service";
import { parseApiError } from "@/utils/apiError";
import { cn, safeExternalUrl } from "@/utils/helpers";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Modal } from "@/components/ui/Modal";

const SESSION_KEY_RE = /^[A-Za-z0-9_-]{1,100}$/;
const isQrImage = (v?: string | null) => Boolean(v && v.startsWith("data:image/"));

const STATE_UI: Record<string, { label: string; variant: "success" | "warning" | "danger" | "neutral" }> = {
  connected: { label: "متصل", variant: "success" },
  qr_ready: { label: "بانتظار مسح QR", variant: "warning" },
  connecting: { label: "جاري الاتصال", variant: "warning" },
  disconnected: { label: "غير متصل", variant: "danger" },
  logged_out: { label: "تم تسجيل الخروج", variant: "neutral" },
};

const StatusMark: React.FC<{ status?: string }> = ({ status }) => {
  if (status === "failed") return <AlertCircle className="h-3.5 w-3.5 text-red-200" />;
  if (status === "read") return <CheckCheck className="h-3.5 w-3.5 text-sky-200" />;
  if (status === "delivered") return <CheckCheck className="h-3.5 w-3.5" />;
  return <Check className="h-3.5 w-3.5" />;
};

interface IncomingCall {
  id: string;
  from: string;
}

/**
 * WhatsApp Web (QR-linked device): start a session, scan the QR, then browse all chats and send messages.
 * Realtime via Socket.IO when NEXT_PUBLIC_WA_WEB_SOCKET_URL is set; otherwise the REST API is polled.
 */
export const WhatsappWebView: React.FC = () => {
  const queryClient = useQueryClient();
  const [sessionKey, setSessionKey] = useState("");
  const [newKey, setNewKey] = useState("");
  const [activeJid, setActiveJid] = useState<string | null>(null);
  const [chatSearch, setChatSearch] = useState("");
  const [sendType, setSendType] = useState<WaSendType>("text");
  const [text, setText] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [incomingCall, setIncomingCall] = useState<IncomingCall | null>(null);
  const [socketLive, setSocketLive] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const sessionsQuery = useQuery({ queryKey: WA_WEB_KEYS.sessions, queryFn: waWebService.listSessions });
  const sessions = useMemo(() => sessionsQuery.data ?? [], [sessionsQuery.data]);
  const selectedKey = sessionKey || sessions[0]?.session_key || "";

  const statusQuery = useQuery({
    queryKey: WA_WEB_KEYS.status(selectedKey),
    queryFn: () => waWebService.getStatus(selectedKey),
    enabled: Boolean(selectedKey),
    // poll every 2.5s until connected (doc: 2–3s); slow heartbeat afterwards
    refetchInterval: (q) => (q.state.data?.data?.state === "connected" ? 30_000 : socketLive ? 10_000 : 2_500),
  });
  const state = statusQuery.data?.data?.state ?? statusQuery.data?.session?.status;
  const connected = state === "connected";
  const qr = statusQuery.data?.data?.qr_base64 || statusQuery.data?.session?.qr_code;

  const chatsQuery = useQuery({
    queryKey: WA_WEB_KEYS.chats(selectedKey),
    queryFn: () => waWebService.getChats(selectedKey),
    enabled: Boolean(selectedKey) && connected,
    refetchInterval: socketLive ? false : 10_000,
  });

  const messagesQuery = useQuery({
    queryKey: WA_WEB_KEYS.messages(selectedKey, activeJid ?? ""),
    queryFn: () => waWebService.getMessages(selectedKey, activeJid!),
    enabled: Boolean(selectedKey && activeJid && connected),
    refetchInterval: socketLive ? false : 5_000,
  });
  const messages = useMemo(() => messagesQuery.data ?? [], [messagesQuery.data]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, activeJid]);

  // Optional realtime (Socket.IO)
  useEffect(() => {
    if (!ENV.WA_WEB_SOCKET_URL || !selectedKey) return;
    let disposed = false;
    let cleanup: (() => void) | null = null;

    void import("socket.io-client").then(({ io }) => {
      if (disposed) return;
      const socket = io(ENV.WA_WEB_SOCKET_URL, { transports: ["websocket"] });
      const refresh = (key: readonly unknown[]) => void queryClient.invalidateQueries({ queryKey: key });
      socket.on("connect", () => {
        setSocketLive(true);
        socket.emit("join_session", selectedKey);
      });
      socket.on("disconnect", () => setSocketLive(false));
      socket.on("qr", () => refresh(WA_WEB_KEYS.status(selectedKey)));
      socket.on("connection.update", () => {
        refresh(WA_WEB_KEYS.status(selectedKey));
        refresh(WA_WEB_KEYS.sessions);
      });
      socket.on("history.synced", () => refresh(WA_WEB_KEYS.chats(selectedKey)));
      socket.on("chats.upsert", () => refresh(WA_WEB_KEYS.chats(selectedKey)));
      socket.on("messages.upsert", () => {
        refresh(WA_WEB_KEYS.chats(selectedKey));
        refresh(["wa-web", "messages", selectedKey]);
      });
      socket.on("messages.update", () => refresh(["wa-web", "messages", selectedKey]));
      socket.on("call", (payload: { id?: string; call_id?: string; from?: string; call_from?: string }) => {
        const id = payload.call_id ?? payload.id;
        const from = payload.call_from ?? payload.from;
        if (id && from) setIncomingCall({ id, from: from.split("@")[0] ?? from });
      });
      cleanup = () => {
        socket.disconnect();
        setSocketLive(false);
      };
    });

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [selectedKey, queryClient]);

  const startMutation = useMutation({
    mutationFn: (key: string) => waWebService.startSession(key),
    onSuccess: (_d, key) => {
      toast.success("تم بدء الجلسة، امسح رمز QR من واتساب");
      setSessionKey(key);
      setNewKey("");
      void queryClient.invalidateQueries({ queryKey: WA_WEB_KEYS.sessions });
      void queryClient.invalidateQueries({ queryKey: WA_WEB_KEYS.status(key) });
    },
    onError: (err) => toast.error(parseApiError(err, "تعذر بدء الجلسة").message),
  });

  const logoutMutation = useMutation({
    mutationFn: () => waWebService.logout(selectedKey),
    onSuccess: () => {
      toast.success("تم تسجيل الخروج من واتساب");
      setConfirmLogout(false);
      setActiveJid(null);
      void queryClient.invalidateQueries({ queryKey: ["wa-web"] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const activeChat = chatsQuery.data?.find((c) => c.jid === activeJid);
  const sendMutation = useMutation({
    mutationFn: () => {
      const to = activeChat?.phone || (activeJid ?? "").split("@")[0] || "";
      return waWebService.sendMessage(selectedKey, {
        to,
        type: sendType,
        ...(sendType === "text"
          ? { text: text.trim() }
          : { media_url: mediaUrl.trim(), caption: text.trim() || undefined, file_name: sendType === "document" ? fileName.trim() || undefined : undefined }),
      });
    },
    onSuccess: () => {
      setText("");
      setMediaUrl("");
      setFileName("");
      void queryClient.invalidateQueries({ queryKey: WA_WEB_KEYS.messages(selectedKey, activeJid ?? "") });
      void queryClient.invalidateQueries({ queryKey: WA_WEB_KEYS.chats(selectedKey) });
    },
    onError: (err) => toast.error(parseApiError(err, "فشل إرسال الرسالة").message),
  });

  const rejectCallMutation = useMutation({
    mutationFn: (c: IncomingCall) => waWebService.rejectCall(selectedKey, c.id, c.from),
    onSettled: () => setIncomingCall(null),
  });

  const submitSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (sendType === "text" ? !text.trim() : !safeExternalUrl(mediaUrl)) {
      toast.error(sendType === "text" ? "اكتب رسالة أولاً" : "أدخل رابط ملف صحيح يبدأ بـ https://");
      return;
    }
    sendMutation.mutate();
  };

  const filteredChats = (chatsQuery.data ?? []).filter((c) => {
    const q = chatSearch.trim().toLowerCase();
    return !q || (c.name ?? "").toLowerCase().includes(q) || (c.phone ?? c.jid).includes(q);
  });
  const stateUi = state ? STATE_UI[state] ?? { label: state, variant: "neutral" as const } : null;

  return (
    <div className="space-y-5">
      {/* Session bar */}
      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800 p-4">
        <div className="w-full sm:w-64">
          <Select
            label="الجلسة"
            value={selectedKey}
            onChange={(e) => {
              setSessionKey(e.target.value);
              setActiveJid(null);
            }}
            placeholder={sessions.length ? undefined : "لا توجد جلسات"}
            options={sessions.map((s) => ({ label: `${s.session_key}${s.phone ? ` (${s.phone})` : ""}`, value: s.session_key }))}
          />
        </div>
        <form
          className="flex flex-1 items-end gap-2 min-w-[260px]"
          onSubmit={(e) => {
            e.preventDefault();
            if (!SESSION_KEY_RE.test(newKey)) return void toast.error("اسم الجلسة: حروف إنجليزية وأرقام و - أو _ فقط");
            startMutation.mutate(newKey);
          }}
        >
          <Input label="جلسة جديدة" value={newKey} onChange={(e) => setNewKey(e.target.value.trim())} placeholder="mazoom_main" dir="ltr" />
          <Button type="submit" isLoading={startMutation.isPending} leftIcon={<Plus className="h-4 w-4" />}>
            بدء
          </Button>
        </form>
        {selectedKey && (
          <div className="flex items-center gap-2">
            {stateUi && <Badge variant={stateUi.variant}>{stateUi.label}</Badge>}
            {socketLive && <Badge variant="info">مباشر</Badge>}
            {selectedKey && !connected && (
              <Button size="sm" variant="ghost" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={() => startMutation.mutate(selectedKey)}>
                إعادة التشغيل
              </Button>
            )}
            {connected && (
              <Button size="sm" variant="ghost" leftIcon={<LogOut className="h-4 w-4" />} onClick={() => setConfirmLogout(true)}>
                تسجيل الخروج
              </Button>
            )}
          </div>
        )}
      </div>

      {!selectedKey ? (
        <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-10 text-center text-slate-500">
          <Smartphone className="mx-auto h-10 w-10 opacity-40" />
          <p className="mt-3 text-sm">ابدأ جلسة جديدة باسم مميز (مثل mazoom_main) ثم امسح رمز QR من واتساب ← الأجهزة المرتبطة.</p>
        </div>
      ) : statusQuery.isLoading ? (
        <LoadingSpinner text="جاري فحص الجلسة..." />
      ) : !connected ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800 p-8 text-center">
          {isQrImage(qr) ? (
            <>
              <img src={qr!} alt="WhatsApp QR" className="h-64 w-64 rounded-2xl border border-slate-100 bg-white p-2" />
              <div className="space-y-1 text-sm text-slate-600 dark:text-slate-300">
                <p className="font-bold">امسح الرمز من تطبيق واتساب</p>
                <p>واتساب ← الإعدادات ← الأجهزة المرتبطة ← ربط جهاز</p>
              </div>
            </>
          ) : (
            <>
              <QrCode className="h-12 w-12 animate-pulse text-slate-300" />
              <p className="text-sm text-slate-500">جاري تجهيز رمز QR...</p>
            </>
          )}
        </div>
      ) : (
        <div className="grid min-h-[520px] grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Chats */}
          <div className="flex max-h-[640px] flex-col rounded-2xl border border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800">
            <div className="border-b border-slate-100 dark:border-slate-700 p-3">
              <p className="mb-2 text-sm font-bold text-slate-700 dark:text-slate-200">
                {statusQuery.data?.data?.name || "واتساب"} <span dir="ltr" className="text-xs font-normal text-slate-400">{statusQuery.data?.data?.phone}</span>
              </p>
              <div className="relative">
                <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={chatSearch}
                  onChange={(e) => setChatSearch(e.target.value)}
                  placeholder="بحث في المحادثات..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 ps-9 pe-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              {chatsQuery.isLoading ? (
                <LoadingSpinner text="جاري تحميل المحادثات..." />
              ) : filteredChats.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">لا توجد محادثات</p>
              ) : (
                filteredChats.map((c) => (
                  <button
                    key={c.jid}
                    type="button"
                    onClick={() => setActiveJid(c.jid)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl p-3 text-start transition-colors cursor-pointer",
                      activeJid === c.jid ? "bg-primary/10" : "hover:bg-slate-50 dark:hover:bg-slate-900/40"
                    )}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-700">
                      {(c.name || c.phone || "؟").charAt(0)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">{c.name || c.phone || c.jid}</span>
                        {(c.unread_count ?? 0) > 0 && <span className="rounded-full bg-emerald-500 px-1.5 text-[10px] font-bold text-white">{c.unread_count}</span>}
                      </span>
                      <span className="block truncate text-xs text-slate-400">{c.last_message || ""}</span>
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Messages */}
          <div className="flex max-h-[640px] flex-col rounded-2xl border border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800 lg:col-span-2">
            {!activeJid ? (
              <div className="m-auto text-center text-slate-400">
                <MessageCircle className="mx-auto h-10 w-10 opacity-40" />
                <p className="mt-2 text-sm">اختر محادثة لعرض الرسائل</p>
              </div>
            ) : (
              <>
                <div className="border-b border-slate-100 dark:border-slate-700 px-4 py-3">
                  <p className="font-bold text-slate-800 dark:text-slate-100">{activeChat?.name || activeChat?.phone || activeJid}</p>
                  <p className="text-xs text-slate-400" dir="ltr">
                    {activeChat?.phone}
                  </p>
                </div>
                <div className="flex-1 space-y-2 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-4">
                  {messagesQuery.isLoading ? (
                    <LoadingSpinner text="جاري تحميل الرسائل..." />
                  ) : messages.length === 0 ? (
                    <p className="py-8 text-center text-sm text-slate-400">لا توجد رسائل</p>
                  ) : (
                    messages.map((m: WaMessage) => {
                      const mine = Number(m.from_me) === 1 || m.from_me === true;
                      const media = safeExternalUrl(m.media_url);
                      return (
                        <div key={m.message_id ?? m.id} className={cn("flex", mine ? "justify-start" : "justify-end")}>
                          <div className={cn("max-w-[80%] rounded-2xl px-3.5 py-2 text-sm shadow-sm", mine ? "bg-primary text-white" : "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100")}>
                            {media && m.message_type === "image" && <img src={media} alt="" className="mb-1.5 max-h-60 rounded-xl" />}
                            {media && m.message_type === "video" && <video controls src={media} className="mb-1.5 max-h-60 rounded-xl" />}
                            {media && m.message_type !== "image" && m.message_type !== "video" && (
                              <a href={media} target="_blank" rel="noopener noreferrer" className="mb-1 block underline">
                                📎 فتح المرفق
                              </a>
                            )}
                            {m.body && <p className="whitespace-pre-wrap break-words">{m.body}</p>}
                            <span className={cn("mt-1 flex items-center gap-1 text-[10px]", mine ? "text-white/70" : "text-slate-400")}>
                              {m.message_timestamp}
                              {mine && <StatusMark status={m.status} />}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={endRef} />
                </div>
                <form onSubmit={submitSend} className="space-y-2 border-t border-slate-100 dark:border-slate-700 p-3">
                  <div className="flex gap-2">
                    <div className="w-36 shrink-0">
                      <Select
                        value={sendType}
                        onChange={(e) => setSendType(e.target.value as WaSendType)}
                        options={[
                          { label: "نص", value: "text" },
                          { label: "صورة", value: "image" },
                          { label: "فيديو", value: "video" },
                          { label: "مستند", value: "document" },
                        ]}
                      />
                    </div>
                    {sendType !== "text" && <Input value={mediaUrl} onChange={(e) => setMediaUrl(e.target.value)} placeholder="رابط الملف https://..." dir="ltr" />}
                    {sendType === "document" && <Input value={fileName} onChange={(e) => setFileName(e.target.value)} placeholder="اسم الملف (invite.pdf)" dir="ltr" />}
                  </div>
                  <div className="flex gap-2">
                    <Input value={text} onChange={(e) => setText(e.target.value)} placeholder={sendType === "text" ? "اكتب رسالة..." : "وصف (اختياري)"} />
                    <Button type="submit" isLoading={sendMutation.isPending} leftIcon={<Send className="h-4 w-4" />}>
                      إرسال
                    </Button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      <Modal
        isOpen={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        title="تسجيل الخروج من واتساب"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmLogout(false)}>
              إلغاء
            </Button>
            <Button variant="danger" isLoading={logoutMutation.isPending} onClick={() => logoutMutation.mutate()}>
              تسجيل الخروج
            </Button>
          </div>
        }
      >
        <p className="text-sm text-slate-600 dark:text-slate-300">سيتم فصل الجهاز المرتبط ({selectedKey}). ستحتاج لمسح رمز QR من جديد لإعادة الاتصال.</p>
      </Modal>

      <Modal isOpen={Boolean(incomingCall)} onClose={() => setIncomingCall(null)} title="مكالمة واتساب واردة">
        <div className="space-y-4 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            مكالمة واردة من <span dir="ltr" className="font-bold">{incomingCall?.from}</span>. لا يمكن الرد على المكالمات عبر واتساب ويب، يمكنك رفضها فقط.
          </p>
          <Button variant="danger" leftIcon={<PhoneOff className="h-4 w-4" />} isLoading={rejectCallMutation.isPending} onClick={() => incomingCall && rejectCallMutation.mutate(incomingCall)}>
            رفض المكالمة
          </Button>
        </div>
      </Modal>
    </div>
  );
};
