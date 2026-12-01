// Video4Popup.tsx
import { useCallback, useEffect, useState } from "react";
import { Box, Typography, IconButton, List, ListItem } from "@mui/material";
import {
  ControlPoint,
  Delete,
  InfoOutline,
  PlayCircleOutline,
} from "@mui/icons-material";
import CustomButton from "../../CustomButton/CustomButton";
import TipsVideo from "/assets/images/diy-tips.mp4";
import PopupWrapper from "../../PopupWrapper/PopupWrapper";
import { supabase } from "../../../supabase/supabase";
import { useAuth } from "../../../context/AuthContext";
import { useSlide4 } from "../../../context/Slide4Context";
import toast from "react-hot-toast";
import { COLORS } from "../../../constant/color";
import { getMediaContentType } from "../../../lib/mediaContentType";
import useObjectUrl from "../../../hooks/useObjectUrl";
import { normalizeStoredVideos, type StoredVideo } from "../../../lib/mediaVideos";

interface Video4PopupProps {
  onClose: () => void;
  activeIndex?: number;
}

const Video4Popup = ({ onClose }: Video4PopupProps) => {
  const {
    tips4,
    setTips4,
    upload4,
    setUpload4,
    video4,
    setVideo4,
    duration4,
    setDuration4,
    setSelectedVideoUrl4,
    selectedVideoUrl4,
    setQrPosition4,
  } = useSlide4();

  const [loading, setLoading] = useState(false);
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const { user } = useAuth();
  const generateId = () => Date.now() + Math.random();
  const videoPreviewUrl = useObjectUrl(
    video4?.[0],
    video4?.[0] ? getMediaContentType(video4[0], "video/mp4") : undefined
  );

  // ✅ Handle multiple video files
  const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (files.length === 0) return;

    setFileError(null);

    const validFiles = files.filter((file) => {
      const fileSizeMB = file.size / (1024 * 1024);
      if (fileSizeMB > 50) {
        setFileError(`❌ ${file.name.slice(0, 20)} is too large (max 50MB).`);
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;
    setVideo4(validFiles); // store as an array
  };

  // ✅ Save video URL to the user's "video" array in DB
  const saveVideoUrlToDB = async (
    videoId: string,
    videoUrl: string,
    file: File
  ) => {
    if (!user?.id) {
      console.error("❌ No authenticated user found");
      return;
    }

    try {
      const { data: userData, error: fetchError } = await supabase
        .from("Users")
        .select("video")
        .eq("auth_id", user.id)
        .single();

      console.log("📦 Current user data:", userData);

      if (fetchError) {
        console.error("❌ Error fetching user data:", fetchError);
        return;
      }

      const newVideo = {
        id: videoId,
        url: videoUrl,
        name: file.name,
        size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
        duration: `${Math.floor(duration4 ?? 0)}s`,
      };
      const updatedVideos = userData?.video
        ? [...userData.video, newVideo]
        : [newVideo];

      console.log("🆕 New video array:", updatedVideos);

      const { error: updateError } = await supabase
        .from("Users")
        .update({ video: updatedVideos })
        .eq("auth_id", user.id);

      if (updateError) {
        console.error("❌ Error updating user videos:", updateError);
        return;
      }

      console.log("✅ Video URL saved successfully:", videoUrl);
    } catch (err) {
      console.error("❌ Error saving video to DB:", err);
    }
  };

  // ✅ Upload video to Supabase Storage
  const handleVideoUpload = async () => {
    if (!video4 || video4.length === 0) {
      alert("No video selected");
      return;
    }

    setLoading(true);

    try {
      for (const file of video4) {
        const videoId = generateId().toString();
        const fileExt = file.name.split(".").pop();
        const fileName = `${videoId}.${fileExt}`;
        const filePath = `video/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from("media")
          .upload(filePath, file, {
            cacheControl: "4600",
            upsert: true,
            contentType: getMediaContentType(file, "video/mp4"),
          });

        if (uploadError) {
          console.error("Upload error:", uploadError);
          throw uploadError;
        }

        const { data: publicData } = supabase.storage
          .from("media")
          .getPublicUrl(filePath);

        await saveVideoUrlToDB(videoId, publicData.publicUrl, file);

        // Update qrPosition with the new video URL
        setQrPosition4((prev) => ({
          ...prev,
          url: publicData.publicUrl,
          zIndex: 1000, // Reset zIndex on new upload
        }));
      }

      alert("✅ All videos uploaded successfully!");

      await fetchUserVideos();

      setVideo4(null);
      setDuration4(0);
      setUpload4(false);
      // onClose();
    } catch (err) {
      console.error("Error uploading videos:", err);
      toast.error(err instanceof Error ? err.message : "Video upload failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVideoDelete = () => {
    setVideo4(null);
  };

  const [userVideos, setUserVideos] = useState<StoredVideo[]>([]);

  // ✅ Fetch user videos
  const fetchUserVideos = useCallback(async () => {
    if (!user?.id) return;
    console.log("🎯 Fetching videos for user:", user.id);

    const { data, error } = await supabase
      .from("Users")
      .select("video")
      .eq("auth_id", user.id)
      .single();

    console.log("📥 Supabase fetch result:", { data, error });

    if (error) {
      console.error("❌ Error fetching videos:", error);
      return;
    }

    setUserVideos(normalizeStoredVideos(data?.video));
  }, [user?.id]);

  useEffect(() => {
    if (!user) return;

    const loadVideos = async () => {
      try {
        await fetchUserVideos();
      } catch (err) {
        console.error("Error loading videos:", err);
      }
    };

    loadVideos();
  }, [user, fetchUserVideos]);

  // Delete....
  const handleDeleteVideo = async (videoId: string) => {
    if (!user?.id) return;

    const { data: userData } = await supabase
      .from("Users")
      .select("video")
      .eq("auth_id", user.id)
      .single();

    if (!Array.isArray(userData?.video)) return;

    const updated = userData.video.filter(
      (v: unknown) =>
        !v ||
        typeof v !== "object" ||
        !("id" in v) ||
        String(v.id) !== videoId
    );

    const { error } = await supabase
      .from("Users")
      .update({ video: updated })
      .eq("auth_id", user.id);

    if (!error) {
      setUserVideos(normalizeStoredVideos(updated));
      toast.success("✅ Video deleted successfully");
    }
  };

  return (
    <PopupWrapper
      title="Video"
      onClose={onClose}
      sx={{
        width: { md: 300, sm: 280, xs: "95%" },
        height: { md: 600, sm: 600, xs: 480 },
        left: { md: "58%", sm: "0%", xs: 0 },
        mt: { md: 0, sm: 0, xs: 0 },
        overflow: "hidden",
      }}
    >
      {tips4 && (
        <Box sx={{ height: "100%", overflow: "hidden" }}>
          <Box
            sx={{
              height: 200,
              width: "100%",
              bgcolor: "gray",
              position: "relative",
              display: { md: 'flex', sm: 'flex', xs: 'none' }

            }}
          >
            <video
              src={TipsVideo}
              autoPlay
              loop
              muted
              style={{ width: "100%", height: "100%" }}
            />
          </Box>
          <Box p={2}>
            <Typography
              sx={{
                fontSize: "24px",
                fontWeight: "bold",
                color: "#464646ff",
                textAlign: "center",
              }}
            >
              Add a Free Video Message!
            </Typography>
            <List
              component="ol"
              sx={{
                listStyleType: "decimal",
                fontSize: "14px",
                color: "#444444ff",
                pl: 2,
                "& .MuiListItem-root": {
                  display: "list-item",
                  padding: "4px",
                  margin: 0,
                },
              }}
            >
              <ListItem>You upload a Video recording</ListItem>
              <ListItem>We print a QR in the card</ListItem>
              <ListItem>They scan it to play the message</ListItem>
            </List>
            <Box
              sx={{ display: "flex", flexDirection: "column", gap: 1, mt: 4 }}
            >
              <CustomButton
                title="Add Video"
                width="100%"
                onClick={() => {
                  setTips4(false);
                  setUpload4(true);
                }}
              />
              <CustomButton
                title="Maybe Later"
                width="100%"
                variant="outlined"
                onClick={() => {
                  setTips4(false);
                  setUpload4(true);
                }}
              />
            </Box>
          </Box>
        </Box>
      )}

      {upload4 && (
        <Box>
          {!video4 && (
            <>
              <Box
                component="label"
                sx={{
                  width: "100%",
                  height: "100px",
                  boxSizing: "border-box",
                  position: "relative",
                  overflow: "hidden",
                  borderRadius: "8px",
                  border: "4px dashed #4a7bd5",
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  userSelect: "none",
                  color: "#4a7bd5",
                  fontWeight: "bold",
                  flexDirection: "column",
                  fontSize: "20px",
                }}
              >
                <input
                  type="file"
                  accept="video/*,.mov,.mp4,.m4v"
                  onChange={handleVideoFileChange}
                  multiple
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    opacity: 0,
                    cursor: "pointer",
                  }}
                />
                <ControlPoint fontSize="large" />
                Add Video
              </Box>

              {fileError && (
                <Typography
                  sx={{
                    color: "red",
                    fontSize: "13px",
                    mt: 1,
                    textAlign: "center",
                    fontWeight: 500,
                  }}
                >
                  {fileError}
                </Typography>
              )}

              {userVideos.length > 0 && (
                <Box
                  mt={3}
                  sx={{
                    height: "400px",
                    overflowY: "auto",
                    p: 1,
                    "&::-webkit-scrollbar": {
                      height: "6px",
                      width: "5px",
                    },
                    "&::-webkit-scrollbar-track": {
                      backgroundColor: "#f1f1f1",
                      borderRadius: "20px",
                    },
                    "&::-webkit-scrollbar-thumb": {
                      backgroundColor: COLORS.primary,
                      borderRadius: "20px",
                    },
                  }}
                >
                  <Typography
                    sx={{ fontSize: "16px", fontWeight: "bold", mb: 1 }}
                  >
                    Your Uploaded Videos:
                  </Typography>
                  <Box
                    sx={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 1,
                    }}
                  >
                    {userVideos.map((v) => (
                      <Box
                        key={v.id}
                        onClick={() =>
                          setSelectedVideoUrl4((prev) =>
                            prev === v.url ? null : v.url
                          )
                        }
                        sx={{
                          position: "relative",
                          border:
                            selectedVideoUrl4 === v.url
                              ? "3px solid #3a7bd5"
                              : "1px solid #ccc",
                          borderRadius: 2,
                          overflow: "hidden",
                          width: "100%",
                          cursor: "pointer",
                          opacity: selectedVideoUrl4 === v.url ? 1 : 0.9,
                          transition: "all 0.2s ease-in-out",
                          "&:hover": {
                            borderColor: "#3a7bd5",
                            opacity: 1,
                          },
                        }}
                      >
                        {/* 🎥 Video */}
                        <video
                          id={`video-${v.id}`}
                          src={v.url}
                          controls={playingVideoId ? true : false}
                          style={{
                            width: "100%",
                            height: "150px",
                            objectFit: "contain",
                            // objectFit: "cover",
                          }}
                          onPlay={() => setPlayingVideoId(v.id)}
                          onPause={() => setPlayingVideoId(null)}
                          onEnded={() => setPlayingVideoId(null)}
                        />

                        {/* ▶ Overlay Play Button (hidden when playing) */}
                        {playingVideoId !== v.id && (
                          <Box
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedVideoUrl4((prev) => (prev === v.url ? null : v.url));
                            }}
                            onDoubleClick={(e) => {
                              e.stopPropagation(); // prevent parent click
                              const video = document.getElementById(`video-${v.id}`) as HTMLVideoElement;
                              if (video) {
                                // Pause all other videos
                                document.querySelectorAll("video").forEach((vid) => {
                                  if (vid !== video) vid.pause();
                                });
                                // Play this one
                                video.play();
                              }
                            }}
                            sx={{
                              position: "absolute",
                              top: 0,
                              left: 0,
                              width: "100%",
                              height: "100%",
                              bgcolor: "rgba(0, 0, 0, 0.3)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              transition: "all 0.3s ease",
                              cursor: "pointer",
                              "&:hover": {
                                bgcolor: "rgba(0, 0, 0, 0.4)",
                              },
                            }}
                          >
                            <Box
                              sx={{
                                bgcolor: "#fff",
                                borderRadius: "50%",
                                width: 50,
                                height: 50,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                border: `3px solid ${COLORS.seconday}`,
                                outline: "2px solid white",
                              }}
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                height="30"
                                viewBox="0 0 24 24"
                                width="30"
                                fill="#412485ff"
                              >
                                <path d="M8 5v14l11-7z" />
                              </svg>
                            </Box>
                          </Box>
                        )}

                        {/* 🗑 Delete Button */}
                        <IconButton
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteVideo(v.id);
                          }}
                          sx={{
                            position: "absolute",
                            top: 4,
                            right: 4,
                            bgcolor: "#fff",
                            "&:hover": { bgcolor: "#f3f0f0ff", color: "red" },
                          }}
                        >
                          <Delete fontSize="small" />
                        </IconButton>
                      </Box>
                    ))}
                  </Box>
                </Box>
              )}
            </>
          )}

          {video4 && videoPreviewUrl && (
            <Box sx={{ width: "100%", height: "200px", position: "relative" }}>
              <video
                src={videoPreviewUrl}
                controls
                preload="metadata"
                autoPlay={false}
                onLoadedMetadata={(e) => setDuration4(e.currentTarget.duration)}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  borderRadius: "8px",
                }}
              />
              <IconButton
                onClick={handleVideoDelete}
                sx={{
                  position: "absolute",
                  top: 4,
                  right: 4,
                  bgcolor: "#f0f1f4",
                  "&:hover": { bgcolor: "#f0f1f4", color: "#fd1ecdff" },
                  zIndex: 99,
                }}
                size="small"
                aria-label="Delete uploaded video"
              >
                {/* Delete icon SVG or MUI icon */}
                <Delete />
              </IconButton>

              <Box
                sx={{
                  display: "flex",
                  gap: 4,
                  mt: 1,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Typography
                  sx={{ display: "flex", alignItems: "center", gap: "4px" }}
                >
                  <InfoOutline /> {(video4[0].size / (1024 * 1024)).toFixed(0)}{" "}
                  MB
                </Typography>
                <Typography
                  sx={{ display: "flex", alignItems: "center", gap: "4px" }}
                >
                  <PlayCircleOutline /> {Math.floor(duration4 ?? 0)}s
                </Typography>
              </Box>

              <Box
                sx={{
                  p: 4,
                  mt: 1,
                  borderTop: "1px solid #d4d4d4ff",
                  borderBottom: "1px solid #d4d4d4ff",
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  gap: 1,
                }}
              >
                <input
                  type="checkbox"
                  style={{ width: 80, height: 80, cursor: "pointer" }}
                />
                <Typography sx={{ fontSize: "15px", color: "#929292ff" }}>
                  I confirm this video does not violate DIY Personalisation
                  content rule as outlined in{" "}
                  <Box
                    component="a"
                    href="#"
                    sx={{
                      textDecoration: "none",
                      color: "#4a7bd5",
                      "&:hover": { textDecoration: "underline" },
                    }}
                  >
                    IDEA term and condition
                  </Box>
                </Typography>
              </Box>
              <br />
              <CustomButton
                title="Upload Video"
                width="90%"
                loading={loading}
                // onClick={async () => {
                //   if (!video) {
                //     console.warn("No video selected");
                //     return;
                //   }
                //   setLoading(!loading);
                //   const fileName = `${Date.now()}-${video.name}`;
                //   console.log("Uploading:", fileName);

                //   const { data, error } = await supabase.storage
                //     .from("media")
                //     .upload("video/" + fileName, video, {
                //       cacheControl: "4600",
                //       upsert: true,
                //     });
                //   console.log(data);

                //   if (error) {
                //     console.error("Upload error:", error);
                //     return;
                //   }
                //   // const { data: urlData } = supabase.storage
                //   const {} = supabase.storage
                //     .from("media")
                //     .getPublicUrl(fileName);
                //   setLoading(loading);
                //   onClose();
                //   setVideo(null);
                // }}
                onClick={handleVideoUpload}
              />
            </Box>
          )}
        </Box>
      )}
    </PopupWrapper>
  );
};

export default Video4Popup;
