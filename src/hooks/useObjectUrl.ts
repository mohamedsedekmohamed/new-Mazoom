"use client";

import { useEffect, useMemo } from "react";

/**
 * Safely creates an Object URL for File/Blob previews and guarantees
 * URL.revokeObjectURL cleanup on file change or component unmount.
 */
export function useObjectUrl(file: File | Blob | null | undefined): string | null {
  const objectUrl = useMemo(() => {
    if (!file || typeof URL === "undefined") return null;
    return URL.createObjectURL(file);
  }, [file]);

  useEffect(() => {
    if (!objectUrl) return;
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  return objectUrl;
}
