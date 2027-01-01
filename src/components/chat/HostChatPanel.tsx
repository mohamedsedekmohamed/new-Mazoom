"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCheck,
  ChevronDown,
  Clock,
  FileText,
  Image as ImageIcon,
  Mic,
  Pencil,
  Phone,
  Pin,
  Plus,
  Reply,
  Send,
  Smile,
  Square,
  Trash2,
  UserRound,
  Video,
  X,
} from "lucide-react";
import { getEcho } from "@/lib/echo";
import { mediaService } from "@/services/media.service";
import type { CallType, ChatMessage, ChatUserInfo } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { cn } from "@/utils/helpers";
import { ChatMessageContent, formatFileSize } from "@/components/chat/ChatMessageContent";

export interface ChatPeer {
  id: number;
  name?: string;
  mobile?: string;
}

interface Props {
  peer: ChatPeer;
  /** mobile: back to the hosts list */
  onBack?: () => void;
  onStartCall?: (peer: ChatPeer, type: CallType) => void;
  callDisabled?: boolean;
  /** extra header buttons (info, options menu...) */
  headerActions?: React.ReactNode;
  /** content under the header (e.g. the host info card); a function also gets the chat's user (payment info) once loaded */
  topSlot?: React.ReactNode | ((user: ChatUserInfo | null) => React.ReactNode);
}

const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];
const EMOJIS = ["😀", "😂", "😍", "😊", "😉", "😎", "🤩", "🥰", "😅", "🤔", "😢", "😭", "😡", "👍", "👏", "🙏", "💪", "👌", "❤️", "💚", "🔥", "🎉", "🎊", "💐", "🌹", "✨", "✅", "❌", "⏰", "📍", "📞", "🎁"];

/** Messages grouped per calendar day with WhatsApp-like labels (اليوم / أمس / date) */
function groupByDay(list: ChatMessage[]) {
  const out: { key: string; label: string; items: ChatMessage[] }[] = [];
  const today = new Date();
  const yesterday = new Date(Date.now() - 86_400_000);
  const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  for (const m of list) {
    const d = m.created_at ? new Date(m.created_at) : null;
    const valid = d && !Number.isNaN(d.getTime());
    const key = valid ? d.toDateString() : "unknown";
    const label = !valid
      ? "رسائل"
      : sameDay(d, today)
        ? "اليوم"
        : sameDay(d, yesterday)
          ? "أمس"
          : d.toLocaleDateString("ar-EG", { weekday: "long", day: "numeric", month: "long", year: d.getFullYear() === today.getFullYear() ? undefined : "numeric" });
    const last = out[out.length - 1];
    if (last && last.key === key) last.items.push(m);
    else out.push({ key, label, items: [m] });
  }
  return out;
}

const sameMsg = (a: ChatMessage, b: ChatMessage) =>
  a.id === b.id || (Boolean(a.client_msg_id) && a.client_msg_id === b.client_msg_id);

const upsert = (list: ChatMessage[], msg: ChatMessage) =>
  list.some((m) => sameMsg(m, msg)) ? list.map((m) => (sameMsg(m, msg) ? msg : m)) : [...list, msg];

const timeOf = (m: ChatMessage) => {
  if (m.time) return m.time;
  if (!m.created_at) return "";
  const d = new Date(m.created_at);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
};

const pickVoiceMime = () => {
  if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) return "";
  return ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
};

/**
 * Admin ↔ event-host chat panel, WhatsApp-style (port of old Components/Chat/UserChatModal.jsx core).
 * Realtime on private channel user-chat.{userId}.
 */
export const HostChatPanel: React.FC<Props> = ({ peer, onBack, onStartCall, callDisabled, headerActions, topSlot }) => {
  const userId = peer.id;
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  /** data.user of the messages endpoint, kept with the id it belongs to so another host never shows it */
  const [chatUser, setChatUser] = useState<{ forId: ChatPeer["id"]; user: ChatUserInfo | null } | null>(null);
  const userInfo = chatUser?.forId === userId ? chatUser.user : null;
  const [loading, setLoading] = useState(true);
  const [oldestPage, setOldestPage] = useState(1);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [text, setText] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [video, setVideo] = useState<File | null>(null);
  const [doc, setDoc] = useState<File | null>(null);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [editing, setEditing] = useState<ChatMessage | null>(null);
  const [menuFor, setMenuFor] = useState<ChatMessage["id"] | null>(null);
  const [peerTyping, setPeerTyping] = useState(false);
  const [recording, setRecording] = useState(false);
  const [sending, setSending] = useState(false);
  const [panel, setPanel] = useState<"emoji" | "attach" | null>(null);
  const [contact, setContact] = useState<SharedContact | null>(null);
  const [contactDialog, setContactDialog] = useState<ContactDialogState | null>(null);

  const endRef = useRef<HTMLDivElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const docInput = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastWhisper = useRef(0);

  const scrollToBottom = (behavior: ScrollBehavior = "smooth") =>
    setTimeout(() => endRef.current?.scrollIntoView({ behavior }), 80);

  const markRead = useCallback(() => void mediaService.markAllRead(userId).catch(() => undefined), [userId]);

  // Initial load (latest page) + realtime subscription
  useEffect(() => {
    let cancelled = false;
    let leave: (() => void) | null = null;

    mediaService
      .getLatestMessages(userId)
      .then((page) => {
        if (cancelled) return;
        setMessages(page.messages);
        setChatUser({ forId: userId, user: page.user ?? null });
        setOldestPage(page.currentPage);
        markRead();
        scrollToBottom("auto");
      })
      .catch(() => toast.error("فشل في تحميل المحادثة"))
      .finally(() => !cancelled && setLoading(false));

    const showTyping = (e: { sender_type?: string; is_typing?: boolean }) => {
      if (e.sender_type !== "user") return;
      setPeerTyping(Boolean(e.is_typing));
      if (typingTimer.current) clearTimeout(typingTimer.current);
      if (e.is_typing) typingTimer.current = setTimeout(() => setPeerTyping(false), 3000);
    };

    getEcho()
      .then((echo) => {
        if (cancelled) return;
        const name = `user-chat.${userId}`;
        echo
          .private(name)
          .listen(".user_chat_event", (e: ChatMessage) => {
            setMessages((prev) => upsert(prev, e));
            if (!e.is_admin) markRead();
            scrollToBottom();
          })
          .listen(".user_chat_delivered_event", (e: { message_ids?: ChatMessage["id"][] }) => {
            const ids = e.message_ids ?? [];
            setMessages((prev) => prev.map((m) => (ids.includes(m.id) ? { ...m, is_delivered: true } : m)));
          })
          .listen(".user_chat_read_event", () => {
            setMessages((prev) => prev.map((m) => (m.is_admin ? { ...m, is_user_read: true, delivery_status: "read" } : m)));
          })
          .listen(".user_chat_reaction_event", (e: { message_id: ChatMessage["id"]; reactions: ChatMessage["reactions"] }) => {
            setMessages((prev) => prev.map((m) => (m.id === e.message_id ? { ...m, reactions: e.reactions } : m)));
          })
          .listen(".user_chat_edited_event", (e: { message_id: ChatMessage["id"]; msg: string }) => {
            setMessages((prev) => prev.map((m) => (m.id === e.message_id ? { ...m, msg: e.msg, is_edited: true } : m)));
          })
          .listen(".user_chat_deleted_event", (e: { message_id: ChatMessage["id"] }) => {
            setMessages((prev) => prev.map((m) => (m.id === e.message_id ? { ...m, is_deleted: true } : m)));
          })
          .listen(".user_chat_pinned_event", (e: { message_id: ChatMessage["id"]; is_pinned: boolean }) => {
            setMessages((prev) => prev.map((m) => (m.id === e.message_id ? { ...m, is_pinned: e.is_pinned } : m)));
          })
          .listen(".user_chat_typing_event", showTyping)
          .listenForWhisper("typing", showTyping);
        leave = () => echo.leave(name);
      })
      .catch(() => {
        /* realtime unavailable: chat still works by reloading */
      });

    return () => {
      cancelled = true;
      leave?.();
      if (typingTimer.current) clearTimeout(typingTimer.current);
      recorderRef.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, [userId, markRead]);

  const loadOlder = async () => {
    if (oldestPage <= 1 || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const page = await mediaService.getMessages(userId, oldestPage - 1);
      setMessages((prev) => [...page.messages.filter((m) => !prev.some((p) => sameMsg(p, m))), ...prev]);
      setOldestPage(page.currentPage);
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setLoadingOlder(false);
    }
  };

  const whisperTyping = () => {
    const now = Date.now();
    if (now - lastWhisper.current < 2000) return; // throttle
    lastWhisper.current = now;
    void getEcho()
      .then((echo) => echo.private(`user-chat.${userId}`).whisper("typing", { sender_type: "admin", is_typing: true }))
      .catch(() => undefined);
  };

  const resetDraft = () => {
    setText("");
    setImages([]);
    setVideo(null);
    setDoc(null);
    setContact(null);
    setReplyTo(null);
  };

  /** "جهة اتصال": the phone's own contacts (Contact Picker API — Chrome on Android), else manual entry */
  const pickContact = async () => {
    setPanel(null);
    if (!canUsePhoneContacts()) {
      setContactDialog({ name: "", phones: [] });
      return;
    }
    try {
      const nav = navigator as Navigator & { contacts: { select: (props: string[], opts: { multiple: boolean }) => Promise<Array<{ name?: string[]; tel?: string[] }>> } };
      const [picked] = await nav.contacts.select(["name", "tel"], { multiple: false });
      if (!picked) return; // user closed the picker
      const name = picked.name?.find((n) => n.trim())?.trim() ?? "";
      const phones = Array.from(new Set((picked.tel ?? []).map((t) => t.trim()).filter(Boolean)));
      if (name && phones.length === 1) setContact({ name, phone: phones[0]! });
      else setContactDialog({ name, phones }); // no name / several numbers / no number: confirm in the dialog
    } catch {
      // picker refused or failed: fall back to typing it
      setContactDialog({ name: "", phones: [] });
    }
  };

  const dispatch = async (draft: { text: string; images: File[]; video: File | null; doc: File | null; contact?: SharedContact | null; voice?: Blob; replyTo: ChatMessage | null }) => {
    const clientMsgId = `c_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const optimistic: ChatMessage = {
      id: clientMsgId,
      client_msg_id: clientMsgId,
      msg: draft.text || (draft.voice ? "🎤 رسالة صوتية" : draft.images.length || draft.video || draft.doc ? "📎 مرفق" : ""),
      contact: draft.contact ?? null,
      is_admin: true,
      created_at: new Date().toISOString(),
      local_status: "sending",
    };
    setMessages((prev) => [...prev, optimistic]);
    scrollToBottom();

    const fd = new FormData();
    fd.append("user_id", String(userId));
    fd.append("client_msg_id", clientMsgId);
    if (draft.text) fd.append("msg", draft.text);
    if (draft.replyTo) fd.append("reply_to_id", String(draft.replyTo.id));
    if (draft.images.length || draft.video) fd.append("quality", "standard");
    draft.images.forEach((f) => fd.append("images[]", f));
    if (draft.video) fd.append("video", draft.video);
    if (draft.doc) fd.append("document", draft.doc);
    // legacy UserChatModal.jsx: contact[name] + contact[phone]
    if (draft.contact) {
      fd.append("contact[name]", draft.contact.name);
      fd.append("contact[phone]", draft.contact.phone);
    }
    if (draft.voice) {
      const ext = draft.voice.type.includes("ogg") ? "ogg" : draft.voice.type.includes("mp4") ? "mp4" : "webm";
      fd.append("voice", draft.voice, `voice_message.${ext}`);
    }

    try {
      const hasFile = draft.images.length > 0 || Boolean(draft.video || draft.doc || draft.voice);
      let lastPercent = -1;
      const sent = await mediaService.sendMessage(
        fd,
        hasFile
          ? (percent) => {
              if (percent === lastPercent) return;
              lastPercent = percent;
              setMessages((prev) => prev.map((m) => (m.client_msg_id === clientMsgId && m.local_status === "sending" ? { ...m, upload_percent: percent } : m)));
            }
          : undefined
      );
      if (sent) setMessages((prev) => upsert(prev.filter((m) => m.client_msg_id !== clientMsgId || m.id !== clientMsgId), { ...sent, client_msg_id: sent.client_msg_id ?? clientMsgId }));
      else setMessages((prev) => prev.map((m) => (m.client_msg_id === clientMsgId ? { ...m, local_status: undefined } : m)));
    } catch (err) {
      setMessages((prev) => prev.map((m) => (m.client_msg_id === clientMsgId ? { ...m, local_status: "failed" } : m)));
      toast.error(parseApiError(err, "فشل إرسال الرسالة").message);
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = text.trim();

    if (editing) {
      if (!trimmed) return;
      setSending(true);
      try {
        const updated = await mediaService.editMessage(editing.id, trimmed);
        setMessages((prev) => prev.map((m) => (m.id === editing.id ? updated ?? { ...m, msg: trimmed, is_edited: true } : m)));
        toast.success("تم تعديل الرسالة");
      } catch (err) {
        toast.error(parseApiError(err, "فشل تعديل الرسالة").message);
      } finally {
        setSending(false);
        setEditing(null);
        setText("");
      }
      return;
    }

    if (!trimmed && images.length === 0 && !video && !doc && !contact) return;
    const draft = { text: trimmed, images, video, doc, contact, replyTo };
    resetDraft();
    await dispatch(draft);
  };

  const toggleRecording = async () => {
    if (recording) {
      recorderRef.current?.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = pickVoiceMime();
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (ev) => ev.data.size > 0 && chunks.push(ev.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        const blob = new Blob(chunks, { type: rec.mimeType || mime || "audio/webm" });
        if (blob.size > 0) void dispatch({ text: "", images: [], video: null, doc: null, voice: blob, replyTo });
        setReplyTo(null);
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      toast.error("تعذر الوصول إلى الميكروفون، تأكد من السماح بالإذن");
    }
  };

  const doDelete = async (m: ChatMessage, scope: "me" | "everyone") => {
    setMenuFor(null);
    try {
      await mediaService.deleteMessage(m.id, scope);
      setMessages((prev) => (scope === "me" ? prev.filter((x) => x.id !== m.id) : prev.map((x) => (x.id === m.id ? { ...x, is_deleted: true } : x))));
      toast.success(scope === "me" ? "تم الحذف من عندك" : "تم الحذف لدى الجميع");
    } catch (err) {
      toast.error(parseApiError(err, "فشل حذف الرسالة").message);
    }
  };

  const doReact = async (m: ChatMessage, emoji: string) => {
    setMenuFor(null);
    try {
      const r = await mediaService.reactToMessage(m.id, emoji);
      setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, ...r } : x)));
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  const doPin = async (m: ChatMessage) => {
    setMenuFor(null);
    try {
      const pinned = await mediaService.togglePin(m.id);
      setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, is_pinned: pinned } : x)));
      toast.success(pinned ? "تم تثبيت الرسالة 📌" : "تم إلغاء التثبيت");
    } catch {
      toast.error("فشل تثبيت الرسالة");
    }
  };

  const pinned = messages.filter((m) => m.is_pinned && !m.is_deleted);
  const hasDraft = text.trim() || images.length > 0 || video || doc || contact;
  const isReal = (m: ChatMessage) => !m.local_status && typeof m.id === "number";

  const days = groupByDay(messages);

  return (
    <div className="flex h-full min-h-0 flex-col bg-white dark:bg-[#111b21]" dir="rtl">
      {/* Header (WhatsApp style) */}
      <div className="flex items-center gap-3 border-b border-slate-200/70 dark:border-white/5 bg-[#f0f2f5] dark:bg-[#202c33] px-3 py-2.5">
        {onBack && (
          <button type="button" title="رجوع" onClick={onBack} className="rounded-full p-2 text-slate-600 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10 cursor-pointer lg:hidden">
            <ArrowRight className="h-5 w-5" />
          </button>
        )}
        <Avatar name={peer.name} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold text-slate-900 dark:text-[#e9edef]">{peer.name || "صاحب المناسبة"}</p>
          <p className="truncate text-xs text-slate-500 dark:text-[#8696a0]">
            {peerTyping ? <span className="font-bold text-[#00a884]">يكتب الآن...</span> : <span dir="ltr">{peer.mobile}</span>}
          </p>
        </div>
        <div className="flex items-center gap-0.5">
          {onStartCall && (
            <>
              <HeaderIcon title="مكالمة فيديو" disabled={callDisabled} onClick={() => onStartCall(peer, "video")}>
                <Video className="h-5 w-5" />
              </HeaderIcon>
              <HeaderIcon title="مكالمة صوتية" disabled={callDisabled} onClick={() => onStartCall(peer, "voice")}>
                <Phone className="h-5 w-5" />
              </HeaderIcon>
            </>
          )}
          {headerActions}
        </div>
      </div>

      {typeof topSlot === "function" ? topSlot(userInfo) : topSlot}

      {pinned.length > 0 && (
        <div className="flex items-center gap-2 border-b border-slate-200/70 dark:border-white/5 bg-white dark:bg-[#182229] px-4 py-2 text-xs text-slate-600 dark:text-[#d1d7db]">
          <Pin className="h-3.5 w-3.5 shrink-0 text-[#00a884]" />
          <span className="truncate">{pinned[pinned.length - 1]?.msg || "رسالة مثبتة"}</span>
        </div>
      )}

      {/* Messages */}
      <div className="wa-wallpaper relative flex-1 min-h-0 space-y-1 overflow-y-auto px-3 py-4 sm:px-[6%]" onClick={() => setMenuFor(null)}>
        {oldestPage > 1 && !loading && (
          <div className="text-center">
            <button type="button" onClick={loadOlder} disabled={loadingOlder} className="rounded-full bg-white dark:bg-[#202c33] px-4 py-1.5 text-xs font-bold text-[#00a884] shadow-sm cursor-pointer disabled:opacity-60">
              {loadingOlder ? "جاري التحميل..." : "تحميل رسائل أقدم"}
            </button>
          </div>
        )}
        {loading ? (
          <p className="py-10 text-center text-sm text-slate-500">جاري تحميل المحادثة...</p>
        ) : messages.length === 0 ? (
          <div className="mx-auto mt-10 max-w-xs rounded-xl bg-[#fff5c4] dark:bg-[#182229] px-4 py-2.5 text-center text-xs text-slate-700 dark:text-[#ffd279]">
            لا توجد رسائل بعد. ابدأ المحادثة مع {peer.name || "صاحب المناسبة"}.
          </div>
        ) : (
          days.map((day) => (
            <React.Fragment key={day.key}>
              <div className="sticky top-0 z-[1] flex justify-center py-2">
                <span className="rounded-lg bg-white/95 dark:bg-[#182229] px-3 py-1 text-[11px] font-medium text-slate-600 dark:text-[#8696a0] shadow-sm">{day.label}</span>
              </div>
              {day.items.map((m, idx) => {
                const mine = Boolean(m.is_admin);
                const key = m.client_msg_id || String(m.id);
                const firstOfRun = idx === 0 || Boolean(day.items[idx - 1]?.is_admin) !== mine;
                return (
                  <div key={key} className={cn("group flex", mine ? "justify-end" : "justify-start", firstOfRun && "pt-1.5")}>
                    <div className="relative max-w-[85%] sm:max-w-[65%]">
                      <div
                        className={cn(
                          "relative rounded-lg px-2.5 pb-1.5 pt-1.5 text-[14.2px] text-[#111b21] shadow-[0_1px_0.5px_rgba(11,20,26,0.13)] dark:text-[#e9edef]",
                          mine ? "bg-[#d9fdd3] dark:bg-[#005c4b]" : "bg-white dark:bg-[#202c33]",
                          firstOfRun && (mine ? "rounded-se-none" : "rounded-ss-none")
                        )}
                      >
                        {firstOfRun && <BubbleTail mine={mine} />}
                        {m.reply_to && (
                          <div className="mb-1 rounded-md border-s-4 border-[#06cf9c] bg-black/5 dark:bg-black/20 px-2 py-1 text-xs">
                            <span className="line-clamp-2 text-slate-600 dark:text-[#d1d7db]">{m.reply_to.msg || "مرفق"}</span>
                          </div>
                        )}
                        <ChatMessageContent msg={m} />
                        <div className="-mb-0.5 mt-0.5 flex items-center justify-end gap-1 text-[11px] text-slate-500 dark:text-[#ffffff99]">
                          {m.is_pinned && <Pin className="h-3 w-3" />}
                          {m.is_edited && !m.is_deleted && <span>معدلة</span>}
                          <span>{timeOf(m)}</span>
                          {mine &&
                            (m.local_status === "failed" ? (
                              <AlertCircle className="h-3.5 w-3.5 text-red-500" aria-label="فشل الإرسال" />
                            ) : m.local_status === "sending" ? (
                              <span className="inline-flex items-center gap-0.5">
                                {m.upload_percent !== undefined && m.upload_percent < 100 && <span dir="ltr">{m.upload_percent}%</span>}
                                <Clock className="h-3 w-3" aria-label="جاري الإرسال" />
                              </span>
                            ) : m.is_user_read || m.delivery_status === "read" ? (
                              <CheckCheck className="h-4 w-4 text-[#53bdeb]" aria-label="تمت القراءة" />
                            ) : m.is_delivered ? (
                              <CheckCheck className="h-4 w-4" aria-label="تم التسليم" />
                            ) : (
                              <Check className="h-4 w-4" aria-label="تم الإرسال" />
                            ))}
                        </div>

                        {isReal(m) && !m.is_deleted && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setMenuFor(menuFor === m.id ? null : m.id);
                            }}
                            className={cn(
                              "absolute top-0.5 end-0.5 rounded-full p-0.5 text-slate-500 opacity-0 group-hover:opacity-100 focus:opacity-100 cursor-pointer dark:text-[#aebac1]",
                              mine ? "bg-[#d9fdd3] dark:bg-[#005c4b]" : "bg-white dark:bg-[#202c33]"
                            )}
                            title="خيارات"
                          >
                            <ChevronDown className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      {(m.reactions?.length ?? 0) > 0 && (
                        <div className={cn("-mt-1 flex", mine ? "justify-end pe-2" : "justify-start ps-2")}>
                          <span className="rounded-full border border-white dark:border-[#111b21] bg-white dark:bg-[#202c33] px-1.5 py-0.5 text-xs shadow">
                            {m.reactions!.map((r) => r.emoji).join(" ")}
                          </span>
                        </div>
                      )}

                      {menuFor === m.id && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className={cn("absolute z-10 mt-1 w-56 rounded-xl bg-white dark:bg-[#233138] py-2 shadow-xl", mine ? "end-0" : "start-0")}
                        >
                          <div className="mb-1 flex justify-between border-b border-slate-100 dark:border-white/5 px-2 pb-2">
                            {QUICK_REACTIONS.map((emo) => (
                              <button key={emo} type="button" onClick={() => doReact(m, emo)} className={cn("rounded-full p-1 text-xl transition-transform hover:scale-125 cursor-pointer", m.my_reaction === emo && "bg-slate-200 dark:bg-white/10")}>
                                {emo}
                              </button>
                            ))}
                          </div>
                          {[
                            { icon: <Reply className="h-4 w-4" />, label: "رد", run: () => { setReplyTo(m); setMenuFor(null); } },
                            { icon: <Pin className="h-4 w-4" />, label: m.is_pinned ? "إلغاء التثبيت" : "تثبيت", run: () => doPin(m) },
                            ...(mine && m.msg ? [{ icon: <Pencil className="h-4 w-4" />, label: "تعديل", run: () => { setEditing(m); setText(m.msg ?? ""); setMenuFor(null); } }] : []),
                            { icon: <Trash2 className="h-4 w-4" />, label: "حذف من عندي", run: () => doDelete(m, "me") },
                            ...(mine ? [{ icon: <Trash2 className="h-4 w-4 text-red-500" />, label: "حذف لدى الجميع", run: () => doDelete(m, "everyone") }] : []),
                          ].map((a) => (
                            <button key={a.label} type="button" onClick={a.run} className="flex w-full items-center gap-3 px-4 py-2 text-start text-sm text-slate-700 dark:text-[#d1d7db] hover:bg-slate-100 dark:hover:bg-[#182229] cursor-pointer">
                              {a.icon}
                              {a.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </React.Fragment>
          ))
        )}
        <div ref={endRef} />
      </div>

      {/* Draft bar: reply / edit / attachments */}
      {(replyTo || editing || images.length > 0 || video || doc || contact) && (
        <div className="space-y-1.5 bg-[#f0f2f5] dark:bg-[#202c33] px-4 pt-2 text-xs text-slate-700 dark:text-[#d1d7db]">
          {(replyTo || editing) && (
            <div className="flex items-center gap-2 rounded-lg border-s-4 border-[#06cf9c] bg-white dark:bg-[#111b21] px-3 py-2">
              {editing ? <Pencil className="h-3.5 w-3.5" /> : <Reply className="h-3.5 w-3.5" />}
              <span className="flex-1 truncate">{editing ? `تعديل: ${editing.msg ?? ""}` : `رد على: ${replyTo?.msg || "مرفق"}`}</span>
              <button type="button" onClick={() => { setReplyTo(null); if (editing) { setEditing(null); setText(""); } }} className="cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
          )}
          {[...images.map((f, i) => ({ f, icon: <ImageIcon className="h-3.5 w-3.5" />, remove: () => setImages((p) => p.filter((_, j) => j !== i)) })),
            ...(video ? [{ f: video, icon: <Video className="h-3.5 w-3.5" />, remove: () => setVideo(null) }] : []),
            ...(doc ? [{ f: doc, icon: <FileText className="h-3.5 w-3.5" />, remove: () => setDoc(null) }] : []),
          ].map(({ f, icon, remove }, i) => (
            <div key={`${f.name}-${i}`} className="flex items-center gap-2 rounded-lg bg-white dark:bg-[#111b21] px-3 py-1.5">
              {icon}<span className="flex-1 truncate">{f.name}</span><span>{formatFileSize(f.size)}</span>
              <button type="button" onClick={remove} className="cursor-pointer"><X className="h-3.5 w-3.5" /></button>
            </div>
          ))}
          {contact && (
            <div className="flex items-center gap-2 rounded-lg bg-white dark:bg-[#111b21] px-3 py-1.5">
              <UserRound className="h-3.5 w-3.5" />
              <span className="flex-1 truncate">{contact.name}</span>
              <span dir="ltr" className="tabular-nums">{contact.phone}</span>
              <button type="button" onClick={() => setContact(null)} className="cursor-pointer" title="إزالة جهة الاتصال"><X className="h-3.5 w-3.5" /></button>
            </div>
          )}
        </div>
      )}

      {/* Composer */}
      <form onSubmit={handleSend} className="relative flex items-end gap-1.5 bg-[#f0f2f5] dark:bg-[#202c33] px-3 py-2.5">
        {!editing && (
          <>
            <ComposerIcon title="رموز تعبيرية" active={panel === "emoji"} onClick={() => setPanel(panel === "emoji" ? null : "emoji")}>
              <Smile className="h-6 w-6" />
            </ComposerIcon>
            <ComposerIcon title="إرفاق" active={panel === "attach"} onClick={() => setPanel(panel === "attach" ? null : "attach")}>
              <Plus className={cn("h-6 w-6 transition-transform", panel === "attach" && "rotate-45")} />
            </ComposerIcon>
          </>
        )}

        {panel === "attach" && (
          <div className="absolute bottom-full start-3 z-20 mb-2 w-48 rounded-2xl bg-white dark:bg-[#233138] py-2 shadow-xl">
            {[
              { label: "صور", icon: <ImageIcon className="h-4 w-4" />, color: "bg-[#007bfc]", input: imageInput },
              { label: "فيديو", icon: <Video className="h-4 w-4" />, color: "bg-[#ff2e74]", input: videoInput },
              { label: "مستند", icon: <FileText className="h-4 w-4" />, color: "bg-[#7f66ff]", input: docInput },
            ].map((a) => (
              <button key={a.label} type="button" onClick={() => { setPanel(null); a.input.current?.click(); }} className="flex w-full items-center gap-3 px-4 py-2 text-sm text-slate-700 dark:text-[#d1d7db] hover:bg-slate-100 dark:hover:bg-[#182229] cursor-pointer">
                <span className={cn("flex h-8 w-8 items-center justify-center rounded-full text-white", a.color)}>{a.icon}</span>
                {a.label}
              </button>
            ))}
            <button type="button" onClick={() => void pickContact()} className="flex w-full items-center gap-3 px-4 py-2 text-sm text-slate-700 dark:text-[#d1d7db] hover:bg-slate-100 dark:hover:bg-[#182229] cursor-pointer">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#009de2] text-white"><UserRound className="h-4 w-4" /></span>
              جهة اتصال
            </button>
          </div>
        )}

        {panel === "emoji" && (
          <div className="absolute bottom-full start-3 z-20 mb-2 grid w-72 grid-cols-8 gap-1 rounded-2xl bg-white dark:bg-[#233138] p-3 shadow-xl">
            {EMOJIS.map((emo) => (
              <button key={emo} type="button" onClick={() => setText((t) => t + emo)} className="rounded-lg p-1 text-xl hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer">
                {emo}
              </button>
            ))}
          </div>
        )}

        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            whisperTyping();
          }}
          onFocus={() => setPanel(null)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void handleSend();
            }
          }}
          rows={1}
          placeholder={recording ? "جاري التسجيل..." : "اكتب رسالة"}
          disabled={recording}
          className="max-h-32 min-h-[42px] flex-1 resize-none rounded-lg border-0 bg-white dark:bg-[#2a3942] px-4 py-2.5 text-[15px] text-slate-800 dark:text-[#e9edef] placeholder:text-slate-500 dark:placeholder:text-[#8696a0] focus:outline-none"
        />
        {hasDraft || editing ? (
          <button type="submit" disabled={sending} title="إرسال" className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-[#00a884] text-white hover:bg-[#008f72] disabled:opacity-60 cursor-pointer">
            <Send className="h-5 w-5 -scale-x-100" />
          </button>
        ) : (
          <button
            type="button"
            onClick={toggleRecording}
            title={recording ? "إيقاف وإرسال" : "رسالة صوتية"}
            className={cn("flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full cursor-pointer", recording ? "bg-red-500 text-white animate-pulse" : "text-slate-600 hover:bg-black/5 dark:text-[#8696a0] dark:hover:bg-white/10")}
          >
            {recording ? <Square className="h-4 w-4" /> : <Mic className="h-6 w-6" />}
          </button>
        )}
      </form>

      <input ref={imageInput} type="file" accept="image/*" multiple hidden onChange={(e) => {
          // read the files before clearing the input: the state updater runs later, when the list is already empty
          const picked = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (picked.length) setImages((p) => [...p, ...picked]);
        }} />
      <input ref={videoInput} type="file" accept="video/mp4,video/quicktime,video/webm,video/x-matroska,.mp4,.mov,.webm,.mkv" hidden onChange={(e) => { setVideo(e.target.files?.[0] ?? null); e.target.value = ""; }} />
      <input ref={docInput} type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.txt,.odt,.ods" hidden onChange={(e) => { setDoc(e.target.files?.[0] ?? null); e.target.value = ""; }} />

      {contactDialog && (
        <ContactDialog
          initial={contactDialog}
          onClose={() => setContactDialog(null)}
          onConfirm={(c) => {
            setContact(c);
            setContactDialog(null);
          }}
        />
      )}
    </div>
  );
};

/* ---------- contact sharing ---------- */

type SharedContact = { name: string; phone: string };
/** Prefill from the phone's picker: its name and every number it has (empty when typed by hand) */
type ContactDialogState = { name: string; phones: string[] };

/** Contact Picker API: only Chrome on Android (secure context). Desktop / iPhone fall back to manual entry. */
function canUsePhoneContacts() {
  return typeof window !== "undefined" && window.isSecureContext && "contacts" in navigator && "ContactsManager" in window;
}

const ContactDialog: React.FC<{
  initial: ContactDialogState;
  onClose: () => void;
  onConfirm: (c: SharedContact) => void;
}> = ({ initial, onClose, onConfirm }) => {
  const [name, setName] = useState(initial.name);
  const [phone, setPhone] = useState(initial.phones[0] ?? "");
  const fromPhone = initial.phones.length > 0 || Boolean(initial.name);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return void toast.error("يرجى إدخال الاسم ورقم الهاتف");
    onConfirm({ name: name.trim(), phone: phone.trim() });
  };

  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-black/50 p-4" onClick={onClose} dir="rtl">
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm space-y-4 rounded-2xl bg-white dark:bg-[#233138] p-5 shadow-2xl text-slate-800 dark:text-[#e9edef]"
      >
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-3">
          <h4 className="flex items-center gap-2 font-bold">
            <UserRound className="h-5 w-5 text-[#00a884]" />
            مشاركة جهة اتصال
          </h4>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-red-500 cursor-pointer" aria-label="إغلاق">
            <X className="h-5 w-5" />
          </button>
        </div>

        {!fromPhone && !canUsePhoneContacts() && (
          <p className="rounded-lg bg-slate-50 dark:bg-white/5 px-3 py-2 text-[11px] text-slate-500 dark:text-[#8696a0]">
            اختيار رقم من جهات اتصال الهاتف متاح عند فتح الصفحة من متصفح Chrome على أندرويد. يمكنك هنا كتابة الاسم والرقم.
          </p>
        )}

        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-600 dark:text-[#8696a0]">الاسم</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={150}
            placeholder="اسم الشخص"
            autoFocus={!initial.name}
            className="w-full h-11 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#2a3942] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#00a884]"
          />
        </label>

        {initial.phones.length > 1 ? (
          <fieldset className="space-y-1.5">
            <legend className="text-xs font-semibold text-slate-600 dark:text-[#8696a0] mb-1">اختر الرقم</legend>
            {initial.phones.map((p) => (
              <label key={p} className={cn("flex items-center gap-2 rounded-xl border px-3 py-2 cursor-pointer text-sm", phone === p ? "border-[#00a884] bg-[#00a884]/10" : "border-slate-200 dark:border-white/10")}>
                <input type="radio" name="contact-phone" checked={phone === p} onChange={() => setPhone(p)} className="accent-[#00a884]" />
                <span dir="ltr" className="tabular-nums">{p}</span>
              </label>
            ))}
          </fieldset>
        ) : (
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-600 dark:text-[#8696a0]">رقم الهاتف</span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              maxLength={40}
              inputMode="tel"
              placeholder="+96550000000"
              dir="ltr"
              autoFocus={Boolean(initial.name) && !phone}
              className="w-full h-11 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#2a3942] px-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#00a884]"
            />
          </label>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="rounded-xl bg-slate-100 dark:bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-slate-200 dark:hover:bg-white/15 cursor-pointer">
            إلغاء
          </button>
          <button type="submit" className="rounded-xl bg-[#00a884] px-4 py-2 text-sm font-bold text-white hover:bg-[#008f72] cursor-pointer">
            إرفاق
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
};

/* ---------- small pieces ---------- */

const AVATAR_COLORS = ["bg-[#00a884]", "bg-[#53bdeb]", "bg-[#ff7a59]", "bg-[#a77dff]", "bg-[#f7b500]", "bg-[#25d366]", "bg-[#ef5da8]"];

export const Avatar: React.FC<{ name?: string; size?: "md" | "lg" }> = ({ name, size = "md" }) => {
  const n = (name || "؟").trim();
  const color = AVATAR_COLORS[[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_COLORS.length];
  return (
    <span className={cn("flex shrink-0 items-center justify-center rounded-full font-bold text-white", color, size === "lg" ? "h-12 w-12 text-lg" : "h-10 w-10")}>
      {n.charAt(0).toUpperCase()}
    </span>
  );
};

export const HeaderIcon: React.FC<{ title: string; onClick?: () => void; disabled?: boolean; active?: boolean; danger?: boolean; children: React.ReactNode }> = ({ title, onClick, disabled, active, danger, children }) => (
  <button
    type="button"
    title={title}
    aria-label={title}
    onClick={onClick}
    disabled={disabled}
    className={cn(
      "rounded-full p-2 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40",
      danger ? "text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10" : "text-slate-600 hover:bg-black/5 dark:text-[#aebac1] dark:hover:bg-white/10",
      active && "bg-black/10 dark:bg-white/10"
    )}
  >
    {children}
  </button>
);

const ComposerIcon: React.FC<{ title: string; onClick: () => void; active?: boolean; children: React.ReactNode }> = ({ title, onClick, active, children }) => (
  <button
    type="button"
    title={title}
    onClick={onClick}
    className={cn("flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full text-slate-600 hover:bg-black/5 dark:text-[#8696a0] dark:hover:bg-white/10 cursor-pointer", active && "bg-black/10 dark:bg-white/10")}
  >
    {children}
  </button>
);

/** Small corner "tail" on the first bubble of a run, like WhatsApp (own = left side in RTL) */
const BubbleTail: React.FC<{ mine: boolean }> = ({ mine }) => (
  <svg
    viewBox="0 0 8 10"
    className={cn("absolute top-0 h-2.5 w-2", mine ? "-end-2 fill-[#d9fdd3] dark:fill-[#005c4b]" : "-start-2 -scale-x-100 fill-white dark:fill-[#202c33]")}
    aria-hidden
  >
    <path d="M0 0H8V10L1 1.6C.5 1 .3 0 0 0Z" />
  </svg>
);
