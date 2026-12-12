"use client";

import React from "react";
import { Download, FileText, MapPin, UserRound } from "lucide-react";
import type { ChatMessage } from "@/types";
import { safeExternalUrl } from "@/utils/helpers";

export const formatFileSize = (bytes?: number | null) => {
  if (!bytes || Number.isNaN(bytes)) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

/** Text with clickable http(s) links (no HTML injection: parts are rendered as text nodes) */
const LinkifiedText: React.FC<{ text: string }> = ({ text }) => (
  <>
    {text.split(/(https?:\/\/[^\s]+)/g).map((part, i) => {
      const url = /^https?:\/\//.test(part) ? safeExternalUrl(part) : "";
      return url ? (
        <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="underline break-all">
          {part}
        </a>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      );
    })}
  </>
);

/** Renders one chat message body: attachments (image/video/document/voice), legacy image/voice, location, contact, text */
export const ChatMessageContent: React.FC<{ msg: ChatMessage }> = ({ msg }) => {
  if (msg.is_deleted) return <p className="italic opacity-70">تم حذف هذه الرسالة</p>;

  const atts = Array.isArray(msg.attachments) ? msg.attachments : [];
  const images = atts.filter((a) => a.type === "image");
  const videos = atts.filter((a) => a.type === "video");
  const docs = atts.filter((a) => a.type === "document");
  const voices = atts.filter((a) => a.type === "voice");
  const imageUrls = images.length > 0 ? images.map((a) => a.url) : msg.image ? [msg.image] : [];
  const voiceUrls = voices.length > 0 ? voices.map((a) => a.url) : msg.voice ? [msg.voice] : [];
  const mapUrl = msg.location ? safeExternalUrl(`https://www.google.com/maps?q=${msg.location.lat},${msg.location.lng}`) : "";

  return (
    <div className="space-y-2">
      {imageUrls.length > 0 && (
        <div className={imageUrls.length === 1 ? "max-w-[260px]" : "grid grid-cols-2 gap-1.5 max-w-[280px]"}>
          {imageUrls.map((url, i) => (
            <a key={i} href={safeExternalUrl(url) || undefined} target="_blank" rel="noopener noreferrer">
              <img src={url} alt="صورة" className="w-full max-h-60 rounded-xl object-cover" />
            </a>
          ))}
        </div>
      )}

      {videos.map((v, i) => (
        <video key={v.id ?? i} controls src={v.url} className="max-w-[280px] max-h-64 rounded-xl bg-black" />
      ))}

      {docs.map((d, i) => (
        <a
          key={d.id ?? i}
          href={safeExternalUrl(d.url) || undefined}
          target="_blank"
          rel="noopener noreferrer"
          download={d.name || true}
          className="flex items-center gap-2.5 rounded-xl bg-black/5 dark:bg-white/10 px-3 py-2 min-w-[220px]"
        >
          <FileText className="w-5 h-5 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-bold">{d.name || "مستند"}</span>
            <span className="block text-[11px] opacity-70">{formatFileSize(d.size) || d.mime_type || "ملف"}</span>
          </span>
          <Download className="w-4 h-4 shrink-0" />
        </a>
      ))}

      {voiceUrls.map((url, i) => (
        <audio key={i} controls preload="metadata" src={url} className="h-10 w-[240px]" dir="ltr" />
      ))}

      {msg.location && mapUrl && (
        <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2 rounded-xl bg-black/5 dark:bg-white/10 px-3 py-2 text-xs">
          <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            <span className="block font-bold">{Number(msg.location.is_live) === 1 ? "موقع مباشر" : "موقع على الخريطة"}</span>
            {msg.location.address && <span className="block opacity-80">{msg.location.address}</span>}
          </span>
        </a>
      )}

      {msg.contact && (
        <div className="flex items-center gap-2 rounded-xl bg-black/5 dark:bg-white/10 px-3 py-2 text-xs">
          <UserRound className="w-4 h-4 shrink-0" />
          <span>
            <span className="block font-bold">{msg.contact.name}</span>
            <span className="block opacity-80" dir="ltr">
              {msg.contact.phone}
            </span>
          </span>
        </div>
      )}

      {msg.msg && (
        <p className="whitespace-pre-wrap break-words leading-relaxed">
          <LinkifiedText text={msg.msg} />
        </p>
      )}
    </div>
  );
};
