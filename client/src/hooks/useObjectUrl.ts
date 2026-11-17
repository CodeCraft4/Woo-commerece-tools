import { useEffect, useState } from "react";

const useObjectUrl = (
  blob: Blob | null | undefined,
  contentType?: string
) => {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!blob) {
      setObjectUrl(null);
      return;
    }

    const type = contentType || blob.type;
    const previewBlob =
      type && blob.type !== type ? new Blob([blob], { type }) : blob;
    const url = URL.createObjectURL(previewBlob);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [blob, contentType]);

  return objectUrl;
};

export default useObjectUrl;
