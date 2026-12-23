"use client";

import React, { useMemo, useRef, useState } from "react";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import { Download, Mic, Pause, Play } from "lucide-react";
import { ENV } from "@/constants/env";
import { GUEST_PAGE_KEYS, guestPagesService } from "@/services/guestPages.service";
import { cn, formatChatTime, resolveMediaUrl } from "@/utils/helpers";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { formatClock } from "@/components/waweb/WaVoiceNote";
import { GuestLinkNotFound, Ornament, PAPER, bandStyle } from "@/components/guest/guestOrnament";

/**
 * Bar heights (0–1) for the waveform drawn behind the seek bar. Decorative: the file is on another
 * domain, so its real samples can't be read. Seeded by the voice id so a reply always looks the same,
 * louder in the middle like speech.
 */
export function waveformBars(seed: number, count = 44): number[] {
  let s = (Math.abs(Math.trunc(seed)) * 2654435761) % 4294967296 || 1;
  const next = () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
  return Array.from({ length: count }, (_, i) => {
    const envelope = 0.45 + 0.55 * Math.sin((Math.PI * (i + 0.5)) / count);
    return Math.round((0.25 + 0.75 * next()) * envelope * 100) / 100;
  });
}

/** "admin" replies come from the Mazoom team; anything else ("user") is the event owner */
export const replySender = (userType?: string | null) => (userType === "admin" ? "من فريق معزوم" : "من صاحب المناسبة");

const VoicePlayer: React.FC<{ src: string; seed: number }> = ({ src, seed }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [failed, setFailed] = useState(false);
  const bars = useMemo(() => waveformBars(seed), [seed]);
  const progress = duration ? Math.min(current / duration, 1) : 0;

  if (failed) {
    return (
      <div className="py-6 text-center">
        <p className="font-bold">المتصفح مش قادر يشغّل الرد هنا</p>
        <a
          href={src}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-block font-bold text-[#52716b] underline underline-offset-4"
        >
          افتح الملف الصوتي
        </a>
      </div>
    );
  }

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) void audio.play().catch(() => setFailed(true));
    else audio.pause();
  };

  const syncDuration = (e: React.SyntheticEvent<HTMLAudioElement>) => {
    const d = e.currentTarget.duration;
    setDuration(Number.isFinite(d) ? d : 0);
  };

  return (
    <div className="flex flex-col items-center">
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "إيقاف مؤقت" : "تشغيل الرد"}
        className="flex h-24 w-24 cursor-pointer items-center justify-center rounded-full bg-[#162d2c] text-white ring-8 ring-[#b08d57]/15 transition-colors hover:bg-[#52716b] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#52716b]"
      >
        {playing ? <Pause className="h-9 w-9" fill="currentColor" /> : <Play className="h-9 w-9 translate-x-0.5" fill="currentColor" />}
      </button>

      <div className="relative mt-8 w-full rounded-md focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-[#52716b]">
        <div aria-hidden className="flex h-12 items-center justify-between gap-[3px]">
          {bars.map((v, i) => (
            <span
              key={i}
              className={cn("w-[3px] shrink-0 rounded-full", (i + 0.5) / bars.length <= progress ? "bg-[#b08d57]" : "bg-[#162d2c]/15")}
              style={{ height: `${8 + v * 40}px` }}
            />
          ))}
        </div>
        {/* The seek bar sits over the waveform; in RTL it starts from the right like the bars */}
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.01}
          value={duration ? Math.min(current, duration) : 0}
          disabled={!duration}
          aria-label="موضع التشغيل"
          aria-valuetext={`${formatClock(current)} من ${formatClock(duration)}`}
          onChange={(e) => {
            const audio = audioRef.current;
            if (!audio) return;
            audio.currentTime = Number(e.target.value);
            setCurrent(audio.currentTime);
          }}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-default"
        />
      </div>

      <p className="mt-3 flex w-full justify-between text-sm tabular-nums text-[#52716b]">
        <span dir="ltr">{formatClock(current)}</span>
        <span dir="ltr">{duration ? formatClock(duration) : "--:--"}</span>
      </p>

      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        className="hidden"
        onLoadedMetadata={syncDuration}
        onDurationChange={syncDuration}
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setCurrent(0);
        }}
        onError={() => setFailed(true)}
      />
    </div>
  );
};

const Page: React.FC<{ title: string; subtitle: string; children: React.ReactNode }> = ({ title, subtitle, children }) => (
  <main dir="rtl" className="min-h-screen pb-16 text-[#162d2c]" style={{ background: PAPER }}>
    <header className="bg-[#162d2c] px-6 pb-28 pt-12 text-center text-white" style={bandStyle}>
      <Ornament />
      <h1 className="mt-6 text-2xl font-extrabold sm:text-3xl">{title}</h1>
      <p className="mt-2 text-white/75">{subtitle}</p>
    </header>
    <div className="mx-auto -mt-20 max-w-md px-4">{children}</div>
  </main>
);

const card = "rounded-[28px] bg-white px-6 pb-7 pt-10 shadow-[0_28px_60px_-30px_rgba(22,45,44,0.6)]";

export const VoiceReplyView: React.FC<{ uuId: string }> = ({ uuId }) => {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: GUEST_PAGE_KEYS.voiceReply(uuId),
    queryFn: () => guestPagesService.getVoiceReply(uuId),
    // A guest waiting for a reply can come back to the tab and see it
    refetchOnWindowFocus: true,
  });

  if (isLoading) return <LoadingSpinner fullScreen text="جاري تحميل الرد..." />;
  if ((isError && axios.isAxiosError(error) && error.response?.status === 404) || data?.status === false) {
    return <GuestLinkNotFound message="لا يوجد رد بهذا الرابط. افتح الرابط كما وصلك في الرسالة." />;
  }
  if (isError || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4" style={{ background: PAPER }} dir="rtl">
        <ErrorFallback error={error} onRetry={() => void refetch()} />
      </div>
    );
  }

  const src = resolveMediaUrl(data.voice?.voice, ENV.API_BASE_URL);
  if (!data.has_reply || !src) {
    return (
      <Page title="لم يصلك رد بعد" subtitle="على تهنئتك الصوتية">
        <div className={cn(card, "text-center")}>
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#162d2c]/[0.06]">
            <Mic className="h-7 w-7 text-[#52716b]" />
          </span>
          <p className="mt-5 leading-relaxed text-[#52716b]">صاحب المناسبة لسه ما ردّش. افتح الرابط ده تاني بعدين.</p>
        </div>
      </Page>
    );
  }

  const sentAt = formatChatTime(data.voice?.created_at, new Date(), "ar-EG-u-nu-latn");

  return (
    <Page title="ردّ على تهنئتك الصوتية" subtitle={replySender(data.voice?.user_type)}>
      <section aria-label="الرد الصوتي" className={card}>
        <VoicePlayer src={src} seed={data.voice?.id ?? 1} />
        {sentAt && <p className="mt-6 text-center text-xs text-[#52716b]">أُرسل {sentAt}</p>}
      </section>
      <a
        href={src}
        download
        target="_blank"
        rel="noreferrer"
        className="mx-auto mt-6 flex w-fit items-center gap-2 rounded-full border border-[#162d2c]/15 px-4 py-2 text-sm font-bold hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#52716b]"
      >
        <Download className="h-4 w-4" /> تحميل الرد
      </a>
    </Page>
  );
};
