"use client";

import { useCallback, useState } from "react";
import toast from "react-hot-toast";
import { useObjectUrl } from "@/hooks/useObjectUrl";

interface UseFileUploadOptions {
  maxSizeMB?: number;
  acceptedMimePrefixes?: string[];
}

export function useFileUpload(options: UseFileUploadOptions = {}) {
  const { maxSizeMB = 15, acceptedMimePrefixes } = options;
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const previewUrl = useObjectUrl(file);

  const selectFile = useCallback(
    (candidate: File | null) => {
      setError(null);
      if (!candidate) {
        setFile(null);
        return false;
      }

      if (acceptedMimePrefixes && acceptedMimePrefixes.length > 0) {
        const matchesMime = acceptedMimePrefixes.some((prefix) =>
          candidate.type.startsWith(prefix)
        );
        if (!matchesMime) {
          const msg = "نوع الملف غير مدعوم";
          setError(msg);
          toast.error(msg);
          return false;
        }
      }

      const maxBytes = maxSizeMB * 1024 * 1024;
      if (candidate.size > maxBytes) {
        const msg = `حجم الملف يتجاوز الحد الأقصى (${maxSizeMB} MB)`;
        setError(msg);
        toast.error(msg);
        return false;
      }

      setFile(candidate);
      return true;
    },
    [acceptedMimePrefixes, maxSizeMB]
  );

  const clearFile = useCallback(() => {
    setFile(null);
    setError(null);
  }, []);

  return {
    file,
    previewUrl,
    error,
    selectFile,
    clearFile,
  };
}
