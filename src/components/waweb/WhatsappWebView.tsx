"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  AlertCircle,
  Bell,
  BellOff,
  Check,
  CheckCheck,
  FileText,
  LogOut,
  MessageCircle,
  Mic,
  Paperclip,
  PhoneOff,
  Plus,
  RefreshCw,
  Search,
  Send,
  Smartphone,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { ENV } from "@/constants/env";
import { useObjectUrl } from "@/hooks/useObjectUrl";
import {
  WA_MAX_UPLOAD_MB,
  WA_WEB_KEYS,
  normalizeWaPhone,
  waWebService,
  type WaChat,
  type WaMessage,
  type WaSendPayload,
  type WaSendType,
  type WaSessionStatus,
} from "@/services/waWeb.service";
import {
  applyWaStatusUpdates,
  isForSession,
  upsertWaChats,
  upsertWaMessages,
  type WaChatsUpsert,
  type WaConnectionUpdate,
  type WaMessagesUpdate,
  type WaMessagesUpsert,
} from "@/components/waweb/waRealtime";
import { parseApiError } from "@/utils/apiError";
import { cn, formatChatTime, formatFileSize, safeExternalUrl } from "@/utils/helpers";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Modal } from "@/components/ui/Modal";
import { WaVoiceNote, formatClock } from "@/components/waweb/WaVoiceNote";
import { canRecordVoice, useWaVoiceRecorder } from "@/components/waweb/useWaVoiceRecorder";
import { useWaNewMessageAlerts } from "@/components/waweb/useWaNewMessageAlerts";
import { WaLinkPanel } from "@/components/waweb/WaLinkPanel";

const SESSION_KEY_RE = /^[A-Za-z0-9_-]{1,100}$/;

const AUDIO_MESSAGE_TYPES = new Set(["audio", "ptt", "voice"]);
/** Bodies like "[audio]" / "[image]" are placeholders the backend stores for media without a caption */
const isMediaPlaceholder = (body?: string | null) => /^\[[a-z_]+\]$/i.test(body?.trim() ?? "");
const sendTypeForFile = (f: File): WaSendType =>
  f.type.startsWith("image/") ? "image" : f.type.startsWith("video/") ? "video" : f.type.startsWith("audio/") ? "audio" : "document";
const ACCEPT_BY_TYPE: Partial<Record<WaSendType, string>> = { image: "image/*", video: "video/*", audio: "audio/*" };

const STATE_UI: Record<string, { label: string; variant: "success" | "warning" | "danger" | "neutral" }> = {
  connected: { label: "متصل", variant: "success" },
  qr_ready: { label: "بانتظار الربط", variant: "warning" },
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
 * Realtime via Socket.IO when NEXT_PUBLIC_WA_WEB_SOCKET_URL is set: while the socket is connected nothing is polled.
 * Without it (or while it is down) the REST API is polled, in the background too so new-message alerts still arrive.
 */
export const WhatsappWebView: React.FC = () => {
  const queryClient = useQueryClient();
  const [sessionKey, setSessionKey] = useState("");
  const [newKey, setNewKey] = useState("");
  const [newPhone, setNewPhone] = useState("");
  /** A session started with a phone: its pairing code from the start reply */
  const [started, setStarted] = useState<{ key: string; phone: string; code: string | null } | null>(null);
  const [activeJid, setActiveJid] = useState<string | null>(null);
  const [chatSearch, setChatSearch] = useState("");
  const [sendType, setSendType] = useState<WaSendType>("text");
  const [text, setText] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioPreviewUrl = useObjectUrl(sendType === "audio" ? file : null);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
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
    // The socket pushes QR and connection changes. Without it: every 2.5s until connected (doc: 2–3s), then a slow heartbeat
    refetchInterval: (q) => (socketLive ? false : q.state.data?.data?.state === "connected" ? 30_000 : 2_500),
  });
  const state = statusQuery.data?.data?.state ?? statusQuery.data?.session?.status;
  const connected = state === "connected";
  const qr = statusQuery.data?.data?.qr_base64 || statusQuery.data?.session?.qr_code;

  const chatsQuery = useQuery({
    queryKey: WA_WEB_KEYS.chats(selectedKey),
    queryFn: () => waWebService.getChats(selectedKey),
    enabled: Boolean(selectedKey) && connected,
    refetchInterval: socketLive ? false : 10_000,
    refetchIntervalInBackground: !socketLive,
  });

  const messagesQuery = useQuery({
    queryKey: WA_WEB_KEYS.messages(selectedKey, activeJid ?? ""),
    queryFn: () => waWebService.getMessages(selectedKey, activeJid!),
    enabled: Boolean(selectedKey && activeJid && connected),
    refetchInterval: socketLive ? false : 5_000,
    refetchIntervalInBackground: !socketLive,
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
      // Socket.IO v4 at /socket.io; polling is the fallback when websockets are blocked
      const socket = io(ENV.WA_WEB_SOCKET_URL, { path: "/socket.io", transports: ["websocket", "polling"] });
      const refresh = (key: readonly unknown[]) => void queryClient.invalidateQueries({ queryKey: key });
      const chatsKey = WA_WEB_KEYS.chats(selectedKey);
      /** GET sessions/{key}/chats after new messages; a burst (e.g. history sync) makes one request */
      let chatsTimer: ReturnType<typeof setTimeout> | null = null;
      const refreshChatsSoon = () => {
        if (chatsTimer) clearTimeout(chatsTimer);
        chatsTimer = setTimeout(() => {
          chatsTimer = null;
          refresh(chatsKey);
        }, 400);
      };
      socket.on("connect", () => {
        setSocketLive(true);
        socket.emit("join_session", selectedKey);
        // Catch up on anything that happened while the socket was down (first connect or a reconnect)
        refresh(WA_WEB_KEYS.status(selectedKey));
        refresh(WA_WEB_KEYS.chats(selectedKey));
        refresh(["wa-web", "messages", selectedKey]);
      });
      socket.on("disconnect", () => setSocketLive(false));
      socket.on("qr", () => refresh(WA_WEB_KEYS.status(selectedKey)));
      // The events carry the data itself: it is written straight into the lists (no refetch),
      // and only what the page doesn't hold yet is fetched.
      socket.on("connection.update", (p?: WaConnectionUpdate) => {
        if (p && !isForSession(p, selectedKey)) return;
        if (p?.state) {
          queryClient.setQueryData<WaSessionStatus>(WA_WEB_KEYS.status(selectedKey), (prev) => ({
            ...prev,
            data: { ...prev?.data, session_key: selectedKey, state: p.state!, phone: p.phone ?? prev?.data?.phone, name: p.name ?? prev?.data?.name },
          }));
        }
        refresh(WA_WEB_KEYS.status(selectedKey));
        refresh(WA_WEB_KEYS.sessions);
      });
      socket.on("history.synced", () => refresh(chatsKey));
      // Another session's events are ignored; an event without data falls back to reloading
      socket.on("chats.upsert", (p?: WaChatsUpsert) => {
        if (p && !isForSession(p, selectedKey)) return;
        if (!p?.chats?.length) return void refresh(chatsKey);
        if (!queryClient.getQueryData(chatsKey)) return void refresh(chatsKey);
        queryClient.setQueryData<WaChat[]>(chatsKey, (prev) => upsertWaChats(prev ?? [], p.chats!));
      });
      socket.on("messages.upsert", (p?: WaMessagesUpsert) => {
        if (p && !isForSession(p, selectedKey)) return;
        // Every new message reloads the chats list (last message, unread count, order)
        refreshChatsSoon();
        if (!p?.messages?.length) {
          refresh(["wa-web", "messages", selectedKey]);
          return;
        }
        const byJid = new Map<string, WaMessage[]>();
        p.messages.forEach((m) => m.jid && byJid.set(m.jid, [...(byJid.get(m.jid) ?? []), m]));
        byJid.forEach((msgs, jid) => {
          // only conversations already loaded; others load with their messages when opened
          queryClient.setQueryData<WaMessage[]>(WA_WEB_KEYS.messages(selectedKey, jid), (prev) => (prev ? upsertWaMessages(prev, msgs) : prev));
        });
      });
      socket.on("messages.update", (p?: WaMessagesUpdate) => {
        if (p && !isForSession(p, selectedKey)) return;
        if (!p?.updates?.length) return void refresh(["wa-web", "messages", selectedKey]);
        queryClient.setQueriesData<WaMessage[]>({ queryKey: ["wa-web", "messages", selectedKey] }, (prev) =>
          prev ? applyWaStatusUpdates(prev, p.updates) : prev
        );
      });
      socket.on("call", (payload: { id?: string; call_id?: string; from?: string; call_from?: string }) => {
        const id = payload.call_id ?? payload.id;
        const from = payload.call_from ?? payload.from;
        if (id && from) setIncomingCall({ id, from: from.split("@")[0] ?? from });
      });
      cleanup = () => {
        if (chatsTimer) clearTimeout(chatsTimer);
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
    mutationFn: ({ key, phone }: { key: string; phone?: string }) => waWebService.startSession(key, phone),
    onSuccess: (res, { key, phone }) => {
      toast.success(phone ? "تم بدء الجلسة، اكتب كود الربط في واتساب" : "تم بدء الجلسة، امسح رمز QR من واتساب");
      setStarted(phone ? { key, phone, code: res.data?.pairing_code ?? null } : null);
      setSessionKey(key);
      setNewKey("");
      setNewPhone("");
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

  const deleteMutation = useMutation({
    mutationFn: (key: string) => waWebService.deleteSession(key),
    onSuccess: (_d, key) => {
      toast.success("تم حذف الجلسة");
      setConfirmDelete(false);
      setActiveJid(null);
      // Back to the first remaining session
      setSessionKey("");
      if (started?.key === key) setStarted(null);
      queryClient.setQueryData(WA_WEB_KEYS.sessions, (prev: typeof sessions | undefined) => prev?.filter((s) => s.session_key !== key));
      queryClient.removeQueries({ queryKey: WA_WEB_KEYS.status(key) });
      void queryClient.invalidateQueries({ queryKey: WA_WEB_KEYS.sessions });
    },
    onError: (err) => toast.error(parseApiError(err, "تعذر حذف الجلسة").message),
  });

  const activeChat = chatsQuery.data?.find((c) => c.jid === activeJid);

  const alerts = useWaNewMessageAlerts({
    sessionKey: selectedKey,
    chats: connected ? chatsQuery.data : undefined,
    activeJid,
    activeTitle: activeChat?.name || activeChat?.phone || activeJid?.split("@")[0] || "",
    activeMessages: messagesQuery.data,
    onOpenChat: setActiveJid,
  });

  const clearFile = useCallback(() => {
    setFile(null);
    setFileName("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  /** A picked or recorded file replaces the URL; the type follows the file and its name is pre-filled (editable) */
  const attachFile = useCallback((f: File) => {
    if (f.size > WA_MAX_UPLOAD_MB * 1024 * 1024) {
      toast.error(`حجم الملف أكبر من ${WA_MAX_UPLOAD_MB} ميجابايت، وهو الحد الأقصى للإرسال`);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setFile(f);
    setFileName(f.name);
    setMediaUrl("");
    setSendType(sendTypeForFile(f));
  }, []);

  const recorder = useWaVoiceRecorder(attachFile);
  const startRecording = () => {
    if (!canRecordVoice()) {
      toast.error("المتصفح لا يدعم تسجيل الصوت");
      return;
    }
    recorder.start().catch(() => toast.error("تعذر الوصول إلى الميكروفون، تأكد من منح الصلاحية"));
  };

  const sendMutation = useMutation({
    mutationFn: (payload: WaSendPayload) => waWebService.sendMessage(selectedKey, payload, setUploadPct),
    onSuccess: (sent, payload) => {
      // The reply is the sent message (with media_url): shown at once; the socket's copy is merged by message_id
      const jid = sent?.jid || activeJid;
      if (sent?.message_id && jid) {
        queryClient.setQueryData<WaMessage[]>(WA_WEB_KEYS.messages(selectedKey, jid), (prev) =>
          prev ? upsertWaMessages(prev, [{ ...sent, id: sent.id ?? sent.message_id, from_me: sent.from_me ?? true }]) : prev
        );
      }
      // Voice notes have no caption, so any text typed before recording is kept
      if (payload.type !== "audio") setText("");
      setMediaUrl("");
      if (payload.file) {
        clearFile();
        setSendType("text");
      } else {
        setFileName("");
      }
      // Without the socket (or an older reply without the message) the lists are reloaded
      if (!socketLive || !sent?.message_id) {
        void queryClient.invalidateQueries({ queryKey: WA_WEB_KEYS.messages(selectedKey, activeJid ?? "") });
        void queryClient.invalidateQueries({ queryKey: WA_WEB_KEYS.chats(selectedKey) });
      }
    },
    onError: (err) => toast.error(parseApiError(err, "فشل إرسال الرسالة").message),
    onSettled: () => setUploadPct(null),
  });

  const rejectCallMutation = useMutation({
    mutationFn: (c: IncomingCall) => waWebService.rejectCall(selectedKey, c.id, c.from),
    onSettled: () => setIncomingCall(null),
  });

  const submitSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (sendMutation.isPending) return;
    // The API accepts the full jid; an @lid jid's number part is not a phone number, so never strip it
    const to = activeChat?.phone || activeJid || "";

    if (sendType === "text") {
      if (!text.trim()) {
        toast.error("اكتب رسالة أولاً");
        return;
      }
      sendMutation.mutate({ to, type: "text", text: text.trim() });
      return;
    }

    if (!file && !safeExternalUrl(mediaUrl)) {
      toast.error("اختر ملفاً أو أدخل رابطاً صحيحاً يبدأ بـ https://");
      return;
    }
    const caption = sendType === "audio" ? undefined : text.trim() || undefined;
    const name = fileName.trim() || undefined;
    sendMutation.mutate(
      file
        ? { to, type: sendType, caption, file, file_name: name ?? file.name }
        : { to, type: sendType, caption, media_url: mediaUrl.trim(), file_name: name }
    );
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
            // Optional phone: the start reply then carries the pairing code instead of only preparing the QR
            const phone = newPhone.trim() ? normalizeWaPhone(newPhone) : undefined;
            if (phone === null) return void toast.error("اكتب رقم الواتساب بكود الدولة، أرقام فقط (مثل 201034433148)");
            startMutation.mutate({ key: newKey, phone });
          }}
        >
          <Input label="جلسة جديدة" value={newKey} onChange={(e) => setNewKey(e.target.value.trim())} placeholder="mazoom_main" dir="ltr" />
          <Input
            label="رقم الهاتف (اختياري، للربط بالكود)"
            name="new_session_phone"
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            placeholder="201034433148"
            inputMode="tel"
            dir="ltr"
          />
          <Button type="submit" isLoading={startMutation.isPending} leftIcon={<Plus className="h-4 w-4" />}>
            بدء
          </Button>
        </form>
        {selectedKey && (
          <div className="flex items-center gap-2">
            {stateUi && <Badge variant={stateUi.variant}>{stateUi.label}</Badge>}
            {socketLive && <Badge variant="info">مباشر</Badge>}
            {connected && !socketLive && (
              <span title={ENV.WA_WEB_SOCKET_URL ? "تعذر الاتصال بسيرفر واتساب المباشر، يتم التحديث كل بضع ثوانٍ" : "رابط السيرفر المباشر (NEXT_PUBLIC_WA_WEB_SOCKET_URL) غير مضبوط، يتم التحديث كل بضع ثوانٍ"}>
                <Badge variant="neutral">تحديث دوري</Badge>
              </span>
            )}
            {connected && (
              <Button
                size="sm"
                variant="ghost"
                aria-label={alerts.soundOn ? "كتم صوت الرسائل الجديدة" : "تشغيل صوت الرسائل الجديدة"}
                title={alerts.soundOn ? "كتم صوت الرسائل الجديدة" : "تشغيل صوت الرسائل الجديدة"}
                onClick={alerts.toggleSound}
              >
                {alerts.soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </Button>
            )}
            {connected && alerts.permission === "default" && (
              <Button size="sm" variant="ghost" leftIcon={<Bell className="h-4 w-4" />} onClick={() => void alerts.requestPermission()}>
                تفعيل إشعارات المتصفح
              </Button>
            )}
            {connected && alerts.permission === "denied" && (
              <span title="إشعارات المتصفح مقفولة لهذا الموقع. افتحها من إعدادات المتصفح (رمز القفل بجانب العنوان)">
                <Badge variant="neutral" className="inline-flex items-center gap-1">
                  <BellOff className="h-3.5 w-3.5" /> الإشعارات مقفولة
                </Badge>
              </span>
            )}
            {selectedKey && !connected && (
              <Button size="sm" variant="ghost" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={() => startMutation.mutate({ key: selectedKey })}>
                إعادة التشغيل
              </Button>
            )}
            {connected && (
              <Button size="sm" variant="ghost" leftIcon={<LogOut className="h-4 w-4" />} onClick={() => setConfirmLogout(true)}>
                تسجيل الخروج
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              className="text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
              leftIcon={<Trash2 className="h-4 w-4" />}
              onClick={() => setConfirmDelete(true)}
            >
              حذف الجلسة
            </Button>
          </div>
        )}
      </div>

      {!selectedKey ? (
        <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-10 text-center text-slate-500">
          <Smartphone className="mx-auto h-10 w-10 opacity-40" />
          <p className="mt-3 text-sm">ابدأ جلسة جديدة باسم مميز (مثل mazoom_main)، ثم اربط الرقم بمسح رمز QR أو بكود الربط من واتساب ← الأجهزة المرتبطة.</p>
        </div>
      ) : statusQuery.isLoading ? (
        <LoadingSpinner text="جاري فحص الجلسة..." />
      ) : !connected ? (
        <WaLinkPanel
          key={selectedKey}
          sessionKey={selectedKey}
          qr={qr}
          statusCode={statusQuery.data?.data?.pairing_code}
          initialPhone={started?.key === selectedKey ? started.phone : undefined}
          initialCode={started?.key === selectedKey ? started.code : undefined}
        />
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
                      const type = (m.message_type ?? "").toLowerCase();
                      const isAudio = AUDIO_MESSAGE_TYPES.has(type);
                      const showBody =
                        Boolean(m.body) && !((media || isAudio) && isMediaPlaceholder(m.body)) && !(media && type === "document");
                      return (
                        <div key={m.message_id ?? m.id} className={cn("flex", mine ? "justify-start" : "justify-end")}>
                          <div className={cn("max-w-[80%] rounded-2xl px-3.5 py-2 text-sm shadow-sm", mine ? "bg-primary text-white" : "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100")}>
                            {media && type === "image" && <img src={media} alt="" className="mb-1.5 max-h-60 rounded-xl" />}
                            {media && type === "sticker" && <img src={media} alt="ملصق" className="mb-1.5 h-32 w-32 object-contain" />}
                            {media && type === "video" && <video controls src={media} className="mb-1.5 max-h-60 rounded-xl" />}
                            {media && isAudio && <WaVoiceNote src={media} mine={mine} />}
                            {!media && isAudio && (
                              <p className="flex items-center gap-1.5 opacity-80">
                                <Mic className="h-4 w-4" /> رسالة صوتية غير متاحة
                              </p>
                            )}
                            {media && type !== "image" && type !== "sticker" && type !== "video" && !isAudio && (
                              <a href={media} target="_blank" rel="noopener noreferrer" className="mb-1 flex items-center gap-1.5 underline">
                                <FileText className="h-4 w-4 shrink-0" />
                                {/* a document's body is its file name */}
                                {type === "document" && m.body && !isMediaPlaceholder(m.body) ? m.body : "فتح المرفق"}
                              </a>
                            )}
                            {showBody && <p className="whitespace-pre-wrap break-words">{m.body}</p>}
                            <span className={cn("mt-1 flex items-center gap-1 text-[10px]", mine ? "text-white/70" : "text-slate-400")}>
                              <time dateTime={m.message_timestamp} title={m.message_timestamp}>
                                {formatChatTime(m.message_timestamp)}
                              </time>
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
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    accept={ACCEPT_BY_TYPE[sendType]}
                    onChange={(e) => {
                      const picked = e.target.files?.[0];
                      if (picked) attachFile(picked);
                    }}
                  />
                  {recorder.recording ? (
                    <div className="flex items-center gap-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-300">
                      <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-red-500" />
                      <span className="flex-1">
                        جاري التسجيل{" "}
                        <span dir="ltr" className="font-bold">
                          {formatClock(recorder.seconds)}
                        </span>
                      </span>
                      <Button size="sm" variant="ghost" leftIcon={<Trash2 className="h-4 w-4" />} onClick={recorder.cancel}>
                        إلغاء
                      </Button>
                      <Button size="sm" variant="danger" leftIcon={<Square className="h-4 w-4" />} onClick={recorder.stop}>
                        إيقاف
                      </Button>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap gap-2">
                        <div className="w-36 shrink-0">
                          <Select
                            value={sendType}
                            disabled={sendMutation.isPending}
                            onChange={(e) => {
                              const next = e.target.value as WaSendType;
                              setSendType(next);
                              if (next === "text") clearFile();
                            }}
                            options={[
                              { label: "نص", value: "text" },
                              { label: "صورة", value: "image" },
                              { label: "فيديو", value: "video" },
                              { label: "مستند", value: "document" },
                              { label: "صوت", value: "audio" },
                            ]}
                          />
                        </div>
                        {sendType !== "text" &&
                          (file ? (
                            <div className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-900">
                              {sendType === "audio" ? <Mic className="h-4 w-4 shrink-0 text-primary" /> : <FileText className="h-4 w-4 shrink-0 text-primary" />}
                              <span className="min-w-0 flex-1 truncate" dir="ltr">
                                {file.name}
                              </span>
                              <span className="shrink-0 text-xs text-slate-400" dir="ltr">
                                {formatFileSize(file.size)}
                              </span>
                              <button
                                type="button"
                                onClick={clearFile}
                                disabled={sendMutation.isPending}
                                aria-label="إزالة الملف"
                                className="shrink-0 cursor-pointer rounded-full p-1 text-slate-400 hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          ) : (
                            <Input
                              containerClassName="min-w-[200px] flex-1"
                              value={mediaUrl}
                              onChange={(e) => setMediaUrl(e.target.value)}
                              placeholder="رابط الملف https://... أو ارفع ملف من 📎"
                              dir="ltr"
                            />
                          ))}
                        {sendType !== "text" && (
                          <Input
                            containerClassName="w-full sm:w-56"
                            value={fileName}
                            onChange={(e) => setFileName(e.target.value)}
                            placeholder="اسم الملف عند الإرسال (اختياري)"
                            dir="ltr"
                          />
                        )}
                      </div>
                      {audioPreviewUrl && <audio controls src={audioPreviewUrl} className="h-10 w-full" dir="ltr" />}
                      <div className="flex gap-2">
                        <Input
                          containerClassName="min-w-0 flex-1"
                          value={text}
                          onChange={(e) => setText(e.target.value)}
                          disabled={sendType === "audio"}
                          placeholder={sendType === "text" ? "اكتب رسالة..." : sendType === "audio" ? "الرسائل الصوتية بدون وصف" : "وصف (اختياري)"}
                        />
                        {!file && (
                          <>
                            <Button
                              variant="outline"
                              aria-label="إرفاق ملف"
                              title="إرفاق ملف"
                              disabled={sendMutation.isPending}
                              onClick={() => fileInputRef.current?.click()}
                            >
                              <Paperclip className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              aria-label="تسجيل رسالة صوتية"
                              title="تسجيل رسالة صوتية"
                              disabled={sendMutation.isPending}
                              onClick={startRecording}
                            >
                              <Mic className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                        <Button
                          type="submit"
                          isLoading={sendMutation.isPending}
                          loadingText={uploadPct !== null ? `${uploadPct}%` : undefined}
                          leftIcon={<Send className="h-4 w-4" />}
                        >
                          إرسال
                        </Button>
                      </div>
                    </>
                  )}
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
        <p className="text-sm text-slate-600 dark:text-slate-300">سيتم فصل الجهاز المرتبط ({selectedKey}) ومسح ملفات ربطه من السيرفر. المحادثات المحفوظة تفضل موجودة، وللاتصال من جديد امسح رمز QR أو استخدم كود الربط.</p>
      </Modal>

      <Modal
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="حذف الجلسة"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              إلغاء
            </Button>
            <Button variant="danger" isLoading={deleteMutation.isPending} onClick={() => deleteMutation.mutate(selectedKey)}>
              حذف نهائي
            </Button>
          </div>
        }
      >
        <p className="text-sm text-slate-600 dark:text-slate-300">
          سيتم حذف الجلسة <span dir="ltr" className="font-bold">{selectedKey}</span> نهائياً من القائمة، ولا يمكن التراجع عن ذلك.
          {connected && " الرقم المرتبط بها متصل حالياً."}
        </p>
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
