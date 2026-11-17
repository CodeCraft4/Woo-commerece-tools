import React, {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { Box, Button, IconButton, TextField, Typography } from "@mui/material";
import { Close, Edit, ImageRounded, Link, LinkOff } from "@mui/icons-material";
import { Rnd } from "react-rnd";
import type {
  ElementType,
  StickerType,
  TextElementType,
} from "../../../../../context/AdminEditorContext";

export type TextPatch = Partial<TextElementType>;
export type EditorCanvasHandle = {
  addImage: () => void;
  addText: () => void;
  updateSelectedText: (patch: TextPatch) => void;
  toggleBold: () => void;
  toggleItalic: () => void;
  setFontSize: (n: number) => void;
  setFontFamily: (name: string) => void;
  setColor: (hex: string) => void;
  addSticker: (path: string) => void;
  clearSelection: () => void;
  getSelectedText: () => TextElementType | null;
};

type Props = {
  elements: ElementType[];
  setElements: React.Dispatch<React.SetStateAction<ElementType[]>>;
  textElements: TextElementType[];
  setTextElements: React.Dispatch<React.SetStateAction<TextElementType[]>>;
  stickerElements: StickerType[];
  setStickerElements: React.Dispatch<React.SetStateAction<StickerType[]>>;
  onFocus?: () => void;
  disabled?: boolean;
  canvasScale?: number;
};

const EditorCanvas = forwardRef<EditorCanvasHandle, Props>(
  (
    {
      elements,
      setElements,
      textElements,
      setTextElements,
      stickerElements,
      setStickerElements,
      onFocus,
      disabled = false,
      canvasScale,
    },
    ref
  ) => {
    const [selectedElementId, setSelectedElementId] = useState<string | null>(
      null
    );
    const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
    const [selectedStickerId, setSelectedStickerId] =
      useState<string | null>(null);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);

    const draggingRef = useRef(false);
    const activeElementRef = useRef<string | null>(null);
    const fileRef = useRef<HTMLInputElement>(null);

    const selectedText = useMemo(
      () => textElements.find((t) => t.id === selectedTextId) || null,
      [textElements, selectedTextId]
    );

    const updateTextElement = useCallback((id: string, patch: TextPatch) =>
      setTextElements((prev) =>
        prev.map((e) => (e.id === id ? { ...e, ...patch } : e))
      ), [setTextElements]);

    const allElements = [...elements, ...textElements, ...stickerElements];
    const selectedElements = allElements.filter((element) =>
      selectedIds.includes(element.id)
    );
    const selectedGroupIds = new Set(
      allElements
        .filter((element) => selectedIds.includes(element.id) && element.groupId)
        .map((element) => element.groupId)
        .filter((groupId): groupId is string => Boolean(groupId))
    );
    const canUngroup = selectedGroupIds.size > 0;

    const selectObject = (
      id: string,
      groupId: string | undefined,
      additive: boolean
    ) => {
      if (additive) {
        setSelectedIds((prev) =>
          prev.includes(id)
            ? prev.filter((selectedId) => selectedId !== id)
            : [...prev, id]
        );
        setSelectedElementId(null);
        setSelectedTextId(null);
        setSelectedStickerId(null);
        return;
      }

      const nextIds = groupId
        ? allElements
            .filter((element) => element.groupId === groupId)
            .map((element) => element.id)
        : [id];
      setSelectedIds(nextIds);
      setSelectedElementId(elements.some((element) => element.id === id) ? id : null);
      setSelectedTextId(textElements.some((element) => element.id === id) ? id : null);
      setSelectedStickerId(stickerElements.some((element) => element.id === id) ? id : null);
    };

    const groupSelection = () => {
      if (selectedElements.length < 2) return;
      const groupId = `group_${Date.now()}`;
      setElements((prev) =>
        prev.map((element) =>
          selectedIds.includes(element.id) ? { ...element, groupId } : element
        )
      );
      setTextElements((prev) =>
        prev.map((element) =>
          selectedIds.includes(element.id) ? { ...element, groupId } : element
        )
      );
      setStickerElements((prev) =>
        prev.map((element) =>
          selectedIds.includes(element.id) ? { ...element, groupId } : element
        )
      );
    };

    const ungroupSelection = () => {
      if (!canUngroup) return;
      setElements((prev) =>
        prev.map((element) =>
          selectedGroupIds.has(element.groupId ?? "")
            ? { ...element, groupId: undefined }
            : element
        )
      );
      setTextElements((prev) =>
        prev.map((element) =>
          selectedGroupIds.has(element.groupId ?? "")
            ? { ...element, groupId: undefined }
            : element
        )
      );
      setStickerElements((prev) =>
        prev.map((element) =>
          selectedGroupIds.has(element.groupId ?? "")
            ? { ...element, groupId: undefined }
            : element
        )
      );
    };

    const handleCanvasKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "g") return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || target.closest("input, textarea, [contenteditable='true']"))
      ) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      if (event.shiftKey) {
        ungroupSelection();
      } else {
        groupSelection();
      }
    };

    const selectObjectFromMouseDown = (
      event: MouseEvent | React.MouseEvent,
      id: string,
      groupId?: string
    ) => {
      if (draggingRef.current) return;
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("button, input, textarea, .no-select")
      ) {
        return;
      }
      selectObject(id, groupId, event.shiftKey || event.metaKey || event.ctrlKey);
    };

    const moveSelectedObjects = (id: string, x: number, y: number) => {
      const movedElement = allElements.find((element) => element.id === id);
      if (!movedElement) return;
      const movingIds = movedElement.groupId
        ? allElements
            .filter((element) => element.groupId === movedElement.groupId)
            .map((element) => element.id)
        : selectedIds.includes(id)
          ? selectedIds
          : [id];
      const deltaX = x - movedElement.x;
      const deltaY = y - movedElement.y;
      const updatePositions = <T extends { id: string; x: number; y: number }>(
        items: T[]
      ) =>
        items.map((item) =>
          movingIds.includes(item.id)
            ? { ...item, x: item.x + deltaX, y: item.y + deltaY }
            : item
        );
      setElements(updatePositions);
      setTextElements(updatePositions);
      setStickerElements(updatePositions);
    };

    const resizeSelectedObjects = (
      id: string,
      width: number,
      height: number,
      x: number,
      y: number
    ) => {
      const resizedElement = allElements.find((element) => element.id === id);
      if (!resizedElement) return;

      const scaleX = resizedElement.width > 0 ? width / resizedElement.width : 1;
      const scaleY = resizedElement.height > 0 ? height / resizedElement.height : 1;
      const scaleFont = Math.sqrt(scaleX * scaleY);
      const resizedIds = new Set(
        resizedElement.groupId
          ? allElements
              .filter((element) => element.groupId === resizedElement.groupId)
              .map((element) => element.id)
          : [id]
      );
      const resizeItems = <T extends { id: string; x: number; y: number; width: number; height: number }>(
        items: T[]
      ) =>
        items.map((item) =>
          resizedIds.has(item.id)
            ? {
                ...item,
                x: x + (item.x - resizedElement.x) * scaleX,
                y: y + (item.y - resizedElement.y) * scaleY,
                width: item.width * scaleX,
                height: item.height * scaleY,
              }
            : item
        );

      setElements(resizeItems);
      setTextElements((prev) =>
        resizeItems(prev).map((item) =>
          resizedIds.has(item.id) && typeof item.fontSize === "number"
            ? { ...item, fontSize: item.fontSize * scaleFont }
            : item
        )
      );
      setStickerElements(resizeItems);
    };

    useImperativeHandle(
      ref,
      () => ({
        addImage: () => {
          if (disabled) return; // why: prevent edits when frozen
          const id = `el_${Date.now()}`;
          setElements((prev) => [
            ...prev,
            { id, x: 60, y: 60, width: 200, height: 120, src: null },
          ]);
          setSelectedIds([id]);
          setSelectedElementId(id);
          setSelectedTextId(null);
          setSelectedStickerId(null);
          activeElementRef.current = id;
          fileRef.current?.click();
        },
        addText: () => {
          if (disabled) return;
          const id = `txt_${Date.now()}`;
          setTextElements((prev) => [
            ...prev,
            {
              id,
              x: 60,
              y: 60,
              width: 220,
              height: 64,
              text: "",
              bold: false,
              italic: false,
              fontSize: 20,
              fontFamily: "Arial",
              color: "#000000",
            },
          ]);
          setSelectedIds([id]);
          setSelectedTextId(id);
          setSelectedElementId(null);
          setSelectedStickerId(null);
        },
        updateSelectedText: (patch) =>
          selectedTextId && updateTextElement(selectedTextId, patch),
        toggleBold: () =>
          selectedText &&
          updateTextElement(selectedText.id, { bold: !selectedText.bold }),
        toggleItalic: () =>
          selectedText &&
          updateTextElement(selectedText.id, { italic: !selectedText.italic }),
        setFontSize: (n) =>
          selectedText && updateTextElement(selectedText.id, { fontSize: n }),
        setFontFamily: (name) =>
          selectedText &&
          updateTextElement(selectedText.id, { fontFamily: name }),
        setColor: (hex) =>
          selectedText && updateTextElement(selectedText.id, { color: hex }),
        addSticker: (path) => {
          if (disabled) return;
          const id = `sticker_${Date.now()}`;
          setStickerElements((prev) => [
            ...prev,
            {
              id,
              x: 80,
              y: 80,
              width: 100,
              height: 100,
              sticker: path,
              zIndex: 2 + prev.length,
            },
          ]);
          setSelectedIds([id]);
          setSelectedStickerId(id);
          setSelectedTextId(null);
          setSelectedElementId(null);
        },
        clearSelection: () => {
          setSelectedIds([]);
          setSelectedTextId(null);
          setSelectedElementId(null);
          setSelectedStickerId(null);
        },
        getSelectedText: () => selectedText,
      }),
      [
        disabled,
        selectedText,
        selectedTextId,
        updateTextElement,
        setElements,
        setTextElements,
        setStickerElements,
      ]
    );

    const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file || !activeElementRef.current) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const src = ev.target?.result as string;
        if (!src) return;
        setElements((prev) =>
          prev.map((el) =>
            el.id === activeElementRef.current ? { ...el, src } : el
          )
        );
      };
      reader.readAsDataURL(file);
      e.target.value = "";
    };

    const scale = Math.max(1, canvasScale ?? 1);
    const baseSize = {
      mdW: 500,
      mdH: 700,
      smW: 400,
      smH: 600,
      xsW: 320,
      xsH: 400,
    };

    return (
      <Box
        tabIndex={0}
        onKeyDown={handleCanvasKeyDown}
        onMouseDown={(event: React.MouseEvent<HTMLDivElement>) => {
          event.currentTarget.focus({ preventScroll: true });
          onFocus?.();
        }}
        sx={{
          width: {
            md: `${baseSize.mdW * scale}px`,
            sm: `${baseSize.smW * scale}px`,
            xs: `${baseSize.xsW * scale}px`,
          },
          height: {
            md: `${baseSize.mdH * scale}px`,
            sm: `${baseSize.smH * scale}px`,
            xs: `${baseSize.xsH * scale}px`,
          },
          borderRadius: "12px",
          boxShadow: "3px 5px 8px gray",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          overflow: "visible",
          border: `1px solid lightGray`,
          cursor: disabled ? "not-allowed" : "pointer",
          pointerEvents: disabled ? "none" : "auto", // why: freeze when inactive
          backgroundColor: "#fff",
        }}
      >
        <Box
          sx={{
            width: { md: "500px", sm: "400px", xs: "320px" },
            height: { md: "700px", sm: "600px", xs: 400 },
            borderRadius: "12px",
            position: "relative",
            overflow: "hidden",
            backgroundColor: "#fff",
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        >
        {selectedElements.length > 0 && (
          <Box
            sx={{
              position: "absolute",
              top: 8,
              right: 8,
              zIndex: 100,
              display: "flex",
              alignItems: "center",
              gap: 1,
              p: 0.5,
              borderRadius: 1,
              bgcolor: "rgba(255,255,255,0.95)",
              boxShadow: 1,
            }}
          >
            <Typography variant="caption" sx={{ px: 0.5 }}>
              {selectedElements.length} selected
            </Typography>
            {selectedElements.length === 1 && (
              <Typography variant="caption" color="text.secondary">
                Shift-click to select more · Ctrl+G to group · Ctrl+Shift+G to ungroup
              </Typography>
            )}
            <Button
              size="small"
              startIcon={<Link />}
              disabled={selectedElements.length < 2}
              onClick={groupSelection}
            >
              Group
            </Button>
            <Button
              size="small"
              startIcon={<LinkOff />}
              disabled={!canUngroup}
              onClick={ungroupSelection}
            >
              Ungroup
            </Button>
          </Box>
        )}
        <input
          type="file"
          accept="image/*"
          ref={fileRef}
          style={{ display: "none" }}
          onChange={onFile}
        />

        {elements.map((el) => (
          <Rnd
            key={el.id}
            position={{ x: el.x, y: el.y }}
            size={{ width: el.width, height: el.height }}
            bounds="parent"
            scale={scale}
            onDragStart={() => {
              draggingRef.current = true;
            }}
            onDragStop={(_, d) => {
              moveSelectedObjects(el.id, d.x, d.y);
              setTimeout(() => {
                draggingRef.current = false;
              }, 50);
            }}
            onResizeStart={() => {
              draggingRef.current = true;
            }}
            onResizeStop={(_, __, ref, ___, pos) => {
              resizeSelectedObjects(
                el.id,
                parseFloat(ref.style.width),
                parseFloat(ref.style.height),
                pos.x,
                pos.y
              );
              setTimeout(() => {
                draggingRef.current = false;
              }, 50);
            }}
            style={{
              borderRadius: 8,
              position: "absolute",
              overflow: "visible",
              border: "1px solid #1976d2",
            }}
            resizeHandleStyles={{
              bottomRight: {
                width: "18px",
                height: "18px",
                background: "white",
                border: "1px solid #1976d2",
                borderRadius: "4px",
                right: "-7px",
                bottom: "-7px",
                cursor: "nwse-resize",
              },
            }}
            enableResizing={{
              top: false,
              right: false,
              left: false,
              bottom: false,
              bottomRight: true,
            }}
            onClick={(e: React.MouseEvent) => {
              e.stopPropagation();
              if (draggingRef.current) return;
              activeElementRef.current = el.id;
              if (!e.shiftKey && !e.metaKey && !e.ctrlKey) {
                fileRef.current?.click(); // why: replace on click
              }
            }}
            onMouseDown={(e) =>
              selectObjectFromMouseDown(e, el.id, el.groupId)
            }
          >
            <Box
              sx={{
                position: "absolute",
                top: 4,
                right: 4,
                width: 22,
                height: 22,
                borderRadius: "50%",
                bgcolor: "rgba(0,0,0,0.6)",
                color: "white",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                zIndex: 99,
                "&:hover": { bgcolor: "rgba(0,0,0,0.8)" },
              }}
              onClick={(e) => {
                e.stopPropagation();
                setElements((prev) => prev.filter((p) => p.id !== el.id));
                setSelectedIds((prev) => prev.filter((id) => id !== el.id));
                if (selectedElementId === el.id) setSelectedElementId(null);
              }}
            >
              ✕
            </Box>

            {el.src ? (
              <Box
                component="img"
                src={el.src}
                alt="uploaded"
                sx={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 1 }}
              />
            ) : (
              <Box
                sx={{
                  width: "100%",
                  height: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <ImageRounded sx={{ color: "lightGray", fontSize: 40 }} />
              </Box>
            )}
          </Rnd>
        ))}

        {textElements.map((t) => (
          <Rnd
            key={t.id}
            position={{ x: t.x, y: t.y }}
            size={{ width: t.width, height: t.height }}
            bounds="parent"
            scale={scale}
            onDragStart={() => {
              draggingRef.current = true;
            }}
            onDragStop={(_, d) => {
              moveSelectedObjects(t.id, d.x, d.y);
              setTimeout(() => {
                draggingRef.current = false;
              }, 50);
            }}
            onResizeStart={() => {
              draggingRef.current = true;
            }}
            onResizeStop={(_, __, ref, ___, pos) => {
              resizeSelectedObjects(
                t.id,
                parseFloat(ref.style.width),
                parseFloat(ref.style.height),
                pos.x,
                pos.y
              );
              setTimeout(() => {
                draggingRef.current = false;
              }, 50);
            }}
            style={{
              borderRadius: 8,
              position: "absolute",
              overflow: "visible",
              zIndex: selectedIds.includes(t.id) ? 50 : 30,
              border:
                selectedIds.includes(t.id)
                  ? "2px solid #1976d2"
                  : "1px solid rgba(0,0,0,0.06)",
            }}
            resizeHandleStyles={{
              bottomRight: {
                width: "18px",
                height: "18px",
                background: "white",
                border: "1px solid #1976d2",
                borderRadius: "4px",
                right: "-7px",
                bottom: "-7px",
                cursor: "nwse-resize",
              },
            }}
            enableResizing={{
              top: false,
              right: false,
              left: false,
              bottom: false,
              bottomRight: true,
            }}
            onMouseDown={(e) =>
              selectObjectFromMouseDown(e, t.id, t.groupId)
            }
          >
            <Box
              sx={{
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                p: 1,
              }}
            >
              {selectedTextId === t.id ? (
                <>
                  <TextField
                    multiline
                    value={t.text}
                    onChange={(e) =>
                      updateTextElement(t.id, { text: e.target.value })
                    }
                    variant="standard"
                    autoFocus
                    sx={{
                      width: "100%",
                      fontWeight: t.bold ? 700 : 400,
                      fontStyle: t.italic ? "italic" : "normal",
                      fontSize: t.fontSize,
                      fontFamily: t.fontFamily,
                      color: t.color,
                    }}
                    InputProps={{
                      disableUnderline: true,
                      style: {
                        fontWeight: t.bold ? 700 : 400,
                        fontStyle: t.italic ? "italic" : "normal",
                        fontSize: t.fontSize,
                        fontFamily: t.fontFamily,
                        color: t.color,
                      },
                    }}
                  />
                  <IconButton
                    onClick={(e) => {
                      e.stopPropagation();
                      setTextElements((prev) =>
                        prev.filter((el) => el.id !== t.id)
                      );
                      setSelectedIds((prev) =>
                        prev.filter((id) => id !== t.id)
                      );
                      setSelectedTextId(null);
                    }}
                    sx={{
                      position: "absolute",
                      top: 0,
                      right: 0,
                      bgcolor: "black",
                      color: "white",
                      width: 25,
                      height: 25,
                      zIndex: 2,
                      "&:hover": { bgcolor: "red" },
                    }}
                  >
                    <Close fontSize="small" />
                  </IconButton>
                </>
              ) : (
                <Typography
                  sx={{
                    fontWeight: t.bold ? 700 : 400,
                    fontStyle: t.italic ? "italic" : "normal",
                    fontSize: t.fontSize,
                    fontFamily: t.fontFamily,
                    color: t.color,
                    textAlign: "center",
                    width: "100%",
                    position: "relative",
                    height: "100%",
                    alignItems: "center",
                    justifyContent: "center",
                    display: "flex",
                  }}
                >
                  {t.text}
                  <IconButton
                    onClick={(e) => {
                      e.stopPropagation();
                      selectObject(t.id, t.groupId, false);
                    }}
                    sx={{ position: "absolute", top: -15, right: -8 }}
                  >
                    <Edit color="info" />
                  </IconButton>
                </Typography>
              )}
            </Box>
          </Rnd>
        ))}

        {stickerElements.map((st) => (
          <Rnd
            key={st.id}
            position={{ x: st.x, y: st.y }}
            size={{ width: st.width, height: st.height }}
            bounds="parent"
            scale={scale}
            onDragStop={(_, d) => {
              moveSelectedObjects(st.id, d.x, d.y);
              setTimeout(() => {
                draggingRef.current = false;
              }, 50);
            }}
            onResizeStart={() => {
              draggingRef.current = true;
            }}
            onResizeStop={(_, __, ref, ___, pos) => {
              resizeSelectedObjects(
                st.id,
                parseFloat(ref.style.width),
                parseFloat(ref.style.height),
                pos.x,
                pos.y
              );
              setTimeout(() => {
                draggingRef.current = false;
              }, 50);
            }}
            onMouseDown={(e) =>
              selectObjectFromMouseDown(e, st.id, st.groupId)
            }
            onClick={(e: React.MouseEvent) => {
              e.stopPropagation();
              setStickerElements((prev) =>
                prev.map((s) =>
                  s.id === st.id ? { ...s, zIndex: prev.length + 50 } : s
                )
              );
            }}
            style={{
              borderRadius: 8,
              border:
                selectedIds.includes(st.id)
                  ? "2px solid #1976d2"
                  : "1px solid rgba(0,0,0,0.1)",
              position: "absolute",
              overflow: "visible",
              zIndex: st.zIndex,
            }}
            resizeHandleStyles={{
              bottomRight: {
                width: "18px",
                height: "18px",
                background: "white",
                border: "2px solid #1976d2",
                borderRadius: "4px",
                right: "-7px",
                bottom: "-7px",
                cursor: "nwse-resize",
              },
            }}
            enableResizing={{ top: false, right: false, left: false, bottom: false, bottomRight: true }}
          >
            <Box sx={{ width: "100%", height: "100%", position: "relative" }}>
              <Box
                component="img"
                src={st.sticker}
                alt="sticker"
                sx={{ width: "100%", height: "100%", objectFit: "contain", pointerEvents: "none" }}
              />
              {/* why: only show delete for the active sticker */}
              {selectedStickerId === st.id && (
                <IconButton
                  onClick={() =>
                    {
                      setStickerElements((prev) =>
                        prev.filter((s) => s.id !== st.id)
                      );
                      setSelectedIds((prev) =>
                        prev.filter((id) => id !== st.id)
                      );
                    }
                  }
                  sx={{
                    position: "absolute",
                    top: -12,
                    right: -12,
                    bgcolor: "black",
                    color: "white",
                    width: 28,
                    height: 28,
                    zIndex: 99,
                    "&:hover": { bgcolor: "red" },
                  }}
                >
                  <Close fontSize="small" />
                </IconButton>
              )}
            </Box>
          </Rnd>
        ))}
      </Box>
      </Box>
    );
  }
);

export default EditorCanvas;
