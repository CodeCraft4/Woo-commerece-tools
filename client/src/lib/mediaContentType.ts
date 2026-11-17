const MEDIA_TYPES: Record<string, string> = {
  aac: "audio/aac",
  aiff: "audio/aiff",
  m4a: "audio/mp4",
  mp3: "audio/mpeg",
  mp4: "video/mp4",
  mov: "video/quicktime",
  wav: "audio/wav",
  webm: "video/webm",
};

const IMAGE_TYPES: Record<string, string> = {
  heic: "image/heic",
  heif: "image/heif",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  png: "image/png",
};

export const getImageContentType = (file: File) => {
  if (file.type && file.type !== "application/octet-stream") return file.type;
  const extension = file.name.split(".").pop()?.toLowerCase();
  return (
    (extension && IMAGE_TYPES[extension]) ||
    file.type ||
    "image/jpeg"
  );
};

export const getMediaContentType = (file: File, fallbackType: string) => {
  if (file.type && file.type !== "application/octet-stream") return file.type;
  const extension = file.name.split(".").pop()?.toLowerCase();
  return (extension && MEDIA_TYPES[extension]) || file.type || fallbackType;
};
