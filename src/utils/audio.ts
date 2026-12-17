/** File extension for what MediaRecorder actually produced: Ogg/WebM Opus (Chrome, Firefox, Android) or MP4/AAC (Safari, iPhone) */
export function audioFileExtension(mimeType: string): "ogg" | "m4a" | "webm" {
  if (mimeType.includes("ogg")) return "ogg";
  if (mimeType.includes("mp4") || mimeType.includes("aac")) return "m4a";
  return "webm";
}
