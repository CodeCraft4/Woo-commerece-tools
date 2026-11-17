export type TrimmedPng = {
  file: File;
  width: number;
  height: number;
};

export const fitPngFrame = (width: number, height: number, maxSize = 150) => {
  const scale = maxSize / Math.max(width, height);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
};

export const trimTransparentPng = async (file: File): Promise<TrimmedPng> => {
  let drawable: CanvasImageSource | null = null;
  let imageWidth = 0;
  let imageHeight = 0;
  let cleanup = () => {};

  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      drawable = bitmap;
      imageWidth = bitmap.width;
      imageHeight = bitmap.height;
      cleanup = () => bitmap.close();
    } catch {
      // Older Safari versions may expose createImageBitmap without decoding PNG files.
    }
  }

  if (!drawable) {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    try {
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("Unable to decode PNG image."));
        image.src = objectUrl;
      });
    } catch (error) {
      URL.revokeObjectURL(objectUrl);
      throw error;
    }
    drawable = image;
    imageWidth = image.naturalWidth;
    imageHeight = image.naturalHeight;
    cleanup = () => URL.revokeObjectURL(objectUrl);
  }

  if (imageWidth * imageHeight > 8_000_000) {
    cleanup();
    return { file, width: imageWidth, height: imageHeight };
  }

  try {
    const canvas = document.createElement("canvas");
    canvas.width = imageWidth;
    canvas.height = imageHeight;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Unable to process PNG image.");

    context.drawImage(drawable, 0, 0);
    const { data } = context.getImageData(0, 0, imageWidth, imageHeight);
    let left = imageWidth;
    let top = imageHeight;
    let right = -1;
    let bottom = -1;

    for (let y = 0; y < imageHeight; y += 1) {
      for (let x = 0; x < imageWidth; x += 1) {
        if (data[(y * imageWidth + x) * 4 + 3] <= 12) continue;
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x);
        bottom = Math.max(bottom, y);
      }
    }

    if (right < left || bottom < top) {
      throw new Error("This PNG has no visible image content.");
    }

    const width = right - left + 1;
    const height = bottom - top + 1;
    if (width === imageWidth && height === imageHeight) {
      return { file, width, height };
    }

    const croppedCanvas = document.createElement("canvas");
    croppedCanvas.width = width;
    croppedCanvas.height = height;
    const croppedContext = croppedCanvas.getContext("2d");
    if (!croppedContext) throw new Error("Unable to crop PNG image.");
    croppedContext.drawImage(
      canvas,
      left,
      top,
      width,
      height,
      0,
      0,
      width,
      height
    );

    const blob = await new Promise<Blob>((resolve, reject) => {
      croppedCanvas.toBlob((result) => {
        if (result) resolve(result);
        else reject(new Error("Unable to encode cropped PNG image."));
      }, "image/png");
    });

    return {
      file: new File([blob], file.name, {
        type: "image/png",
        lastModified: file.lastModified,
      }),
      width,
      height,
    };
  } finally {
    cleanup();
  }
};

export const trimTransparentPngUrl = async (
  src: string,
  fileName?: string
): Promise<{ src: string; width: number; height: number } | null> => {
  const isPng =
    /^data:image\/png/i.test(src) ||
    /\.png(?:$|[?#])/i.test(fileName ?? "") ||
    /\.png(?:$|[?#])/i.test(src);
  if (!isPng) return null;

  const response = await fetch(src);
  if (!response.ok) {
    throw new Error(`Image download failed (${response.status}).`);
  }
  const blob = await response.blob();
  const file = new File([blob], fileName || "image.png", {
    type: "image/png",
  });
  const trimmed = await trimTransparentPng(file);
  if (trimmed.file === file) {
    return { src, width: trimmed.width, height: trimmed.height };
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Unable to read processed PNG image."));
    };
    reader.onerror = () => reject(reader.error ?? new Error("Unable to read processed PNG image."));
    reader.readAsDataURL(trimmed.file);
  });

  return { src: dataUrl, width: trimmed.width, height: trimmed.height };
};
