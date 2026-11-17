export type GroupableImage = {
  id: string | number;
  groupId?: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export const moveImageGroup = <T extends GroupableImage>(
  images: T[],
  id: T["id"],
  x: number,
  y: number
) => {
  const moved = images.find((image) => image.id === id);
  if (!moved) return images;

  const deltaX = x - moved.x;
  const deltaY = y - moved.y;
  return images.map((image) =>
    image.id === id || (moved.groupId && image.groupId === moved.groupId)
      ? { ...image, x: image.x + deltaX, y: image.y + deltaY }
      : image
  );
};

export const resizeImageGroup = <T extends GroupableImage>(
  images: T[],
  id: T["id"],
  width: number,
  height: number,
  x: number,
  y: number
) => {
  const resized = images.find((image) => image.id === id);
  if (!resized) return images;

  const scaleX = resized.width > 0 ? width / resized.width : 1;
  const scaleY = resized.height > 0 ? height / resized.height : 1;
  return images.map((image) =>
    image.id === id || (resized.groupId && image.groupId === resized.groupId)
      ? {
          ...image,
          x: x + (image.x - resized.x) * scaleX,
          y: y + (image.y - resized.y) * scaleY,
          width: image.width * scaleX,
          height: image.height * scaleY,
        }
      : image
  );
};
