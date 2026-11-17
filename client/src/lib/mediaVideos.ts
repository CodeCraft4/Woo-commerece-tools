export type StoredVideo = {
  id: string;
  url: string;
  name: string;
  size?: string;
  duration?: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const normalizeStoredVideos = (value: unknown): StoredVideo[] => {
  if (!Array.isArray(value)) return [];

  return value.flatMap((entry): StoredVideo[] => {
    if (!isRecord(entry) || typeof entry.url !== "string" || !entry.url.trim()) {
      return [];
    }

    return [{
      id:
        typeof entry.id === "string" || typeof entry.id === "number"
          ? String(entry.id)
          : entry.url,
      url: entry.url,
      name:
        typeof entry.name === "string" && entry.name.trim()
          ? entry.name
          : "Uploaded video",
      size: typeof entry.size === "string" ? entry.size : undefined,
      duration: typeof entry.duration === "string" ? entry.duration : undefined,
    }];
  });
};
