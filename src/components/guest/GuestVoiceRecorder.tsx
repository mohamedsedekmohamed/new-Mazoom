"use client";

import React, { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Mic, Send, Square, Trash2 } from "lucide-react";
import { useObjectUrl } from "@/hooks/useObjectUrl";
import { ENV } from "@/constants/env";
import { GUEST_PAGE_KEYS, guestPagesService } from "@/services/guestPages.service";
import { mediaService } from "@/services/media.service";
import { parseApiError } from "@/utils/apiError";
import { audioFileExtension } from "@/utils/audio";
import { resolveMediaUrl } from "@/utils/helpers";
import { Button } from "@/components/ui/Button";

interface GuestVoiceRecorderProps {
  eventUserId: number;
  senderName: string;
  isCustom?: boolean;
  onUploaded?: () => void;
}

export const GuestVoiceRecorder: React.FC<GuestVoiceRecorderProps> = ({
  eventUserId,
  senderName,
  isCustom = false,
  onUploaded,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [uploading, setUploading] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const audioPreviewUrl = useObjectUrl(audioBlob);
  const queryClient = useQueryClient();

  // The guest's sent greetings: GET /api/user/chat/voice_msgs/{event_user_id} (events only; private invitations have no such endpoint)
  const voicesQuery = useQuery({
    queryKey: GUEST_PAGE_KEYS.voices(eventUserId),
    queryFn: () => guestPagesService.getVoiceMessages(eventUserId),
    enabled: !isCustom && eventUserId > 0,
  });
  const sentVoices = voicesQuery.data ?? [];

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onstop = () => {
        // Label the file with what the browser really recorded (WebM/Ogg on Chrome/Android, MP4 on iPhone), not "wav"
        const blob = new Blob(chunksRef.current, { type: (recorder.mimeType || "audio/webm").split(";")[0] });
        setAudioBlob(blob);
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      };

      recorder.start();
      setIsRecording(true);
    } catch {
      toast.error("تعذر الوصول إلى الميكروفون، تأكد من منح الصلاحية");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleUpload = async () => {
    if (!audioBlob || uploading) return;
    setUploading(true);
    try {
      const fd = new FormData();
      if (isCustom) {
        fd.append("custom_event_user_id", String(eventUserId));
      } else {
        fd.append("event_user_id", String(eventUserId));
        fd.append("sender_name", senderName);
      }
      fd.append("voice", audioBlob, `voice-message.${audioFileExtension(audioBlob.type)}`);

      await mediaService.uploadVoiceGreeting(fd, isCustom);
      toast.success("تم إرسال التهنئة الصوتية بنجاح");
      setAudioBlob(null);
      if (!isCustom) void queryClient.invalidateQueries({ queryKey: GUEST_PAGE_KEYS.voices(eventUserId) });
      onUploaded?.();
    } catch (error) {
      toast.error(parseApiError(error, "فشل إرسال التهنئة الصوتية").message);
    } finally {
      setUploading(false);
    }
  };

  if (sentVoices.length > 0) {
    return (
      <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 space-y-3">
        <p className="text-sm font-bold text-[#162d2c]">التهنئة الصوتية المرسلة 🎤</p>
        {sentVoices.map((v) => (
          <audio key={v.id} controls preload="metadata" src={resolveMediaUrl(v.voice, ENV.API_BASE_URL)} className="h-9 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 space-y-3">
      <p className="text-sm font-bold text-[#162d2c]">أرسل تهنئة صوتية لصاحب المناسبة</p>

      <div className="flex flex-wrap items-center gap-3">
        {!isRecording ? (
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={startRecording}
            leftIcon={<Mic className="w-4 h-4" />}
            className="bg-[#52716b] hover:bg-[#3f5752]"
          >
            بدء التسجيل الصوتي
          </Button>
        ) : (
          <Button
            type="button"
            variant="danger"
            size="sm"
            onClick={stopRecording}
            leftIcon={<Square className="w-4 h-4" />}
          >
            إيقاف التسجيل
          </Button>
        )}

        {audioPreviewUrl && (
          <>
            <audio controls src={audioPreviewUrl} className="h-9 max-w-full" />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setAudioBlob(null)}
              leftIcon={<Trash2 className="w-4 h-4 text-red-500" />}
            >
              حذف
            </Button>
            <Button
              type="button"
              size="sm"
              isLoading={uploading}
              onClick={handleUpload}
              leftIcon={<Send className="w-4 h-4" />}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              إرسال التسجيل
            </Button>
          </>
        )}
      </div>
    </div>
  );
};
