"use client";

import React, { useRef, useState } from "react";
import { Download, Mic, Pause, Play } from "lucide-react";
import { cn } from "@/utils/helpers";

export const formatClock = (seconds: number) => {
  const s = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** Only one voice note plays at a time, like WhatsApp */
const pauseOtherVoiceNotes = (current: HTMLAudioElement) => {
  document.querySelectorAll<HTMLAudioElement>("audio[data-wa-voice]").forEach((el) => {
    if (el !== current) el.pause();
  });
};

/** WhatsApp-style voice note bubble: play/pause, seek bar and time. Falls back to a download link if the browser can't play the file. */
export const WaVoiceNote: React.FC<{ src: string; mine?: boolean }> = ({ src, mine = false }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <a href={src} target="_blank" rel="noopener noreferrer" download className="mb-1 flex items-center gap-2 underline">
        <Download className="h-4 w-4 shrink-0" />
        تحميل الرسالة الصوتية
      </a>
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
    <div className="mb-1 flex w-60 max-w-full items-center gap-2.5" dir="ltr">
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "إيقاف مؤقت" : "تشغيل"}
        className={cn(
          "flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors",
          mine ? "bg-white/20 text-white hover:bg-white/30" : "bg-primary/10 text-primary hover:bg-primary/20"
        )}
      >
        {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-px" />}
      </button>
      <div className="min-w-0 flex-1">
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.01}
          value={duration ? Math.min(current, duration) : 0}
          disabled={!duration}
          aria-label="موضع التشغيل"
          onChange={(e) => {
            const audio = audioRef.current;
            if (!audio) return;
            audio.currentTime = Number(e.target.value);
            setCurrent(audio.currentTime);
          }}
          className={cn("block h-1 w-full cursor-pointer disabled:cursor-default", mine ? "accent-white" : "accent-primary")}
        />
        <span className={cn("mt-1 flex items-center justify-between text-[10px]", mine ? "text-white/70" : "text-slate-400")}>
          <span>{formatClock(playing || current > 0 ? current : duration)}</span>
          <Mic className="h-3 w-3" />
        </span>
      </div>
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        data-wa-voice=""
        className="hidden"
        onLoadedMetadata={syncDuration}
        onDurationChange={syncDuration}
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
        onPlay={(e) => {
          pauseOtherVoiceNotes(e.currentTarget);
          setPlaying(true);
        }}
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
