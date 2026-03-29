import {
  Download,
  Heart,
  MessageCircle,
  Play,
  Share2,
  ThumbsDown,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { VideoStatus } from "../backend";
import type { Video } from "../backend";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useDeleteVideo,
  useDislikeVideo,
  useLikeVideo,
} from "../hooks/useQueries";
import { useVideoUrl } from "../hooks/useVideoUrl";

interface VideoCardProps {
  video: Video;
  onComment: (video: Video) => void;
  size?: "featured" | "normal";
}

const GRADIENT_PALETTES = [
  "from-violet-900/80 via-fuchsia-900/60 to-cyan-900/80",
  "from-indigo-900/80 via-purple-900/60 to-pink-900/80",
  "from-slate-900/80 via-violet-900/60 to-teal-900/80",
  "from-purple-900/80 via-cyan-900/60 to-violet-900/80",
  "from-fuchsia-900/80 via-indigo-900/60 to-cyan-900/80",
  "from-cyan-900/80 via-purple-900/60 to-fuchsia-900/80",
];

export default function VideoCard({
  video,
  onComment,
  size = "normal",
}: VideoCardProps) {
  const { identity } = useInternetIdentity();
  const videoRef = useRef<HTMLVideoElement>(null);
  const likeMutation = useLikeVideo();
  const dislikeMutation = useDislikeVideo();
  const deleteMutation = useDeleteVideo();
  const videoUrl = useVideoUrl(video.blobId);

  const isOwner =
    identity && video.owner.toString() !== "2vxsx-fae"
      ? video.owner.toString() === identity.getPrincipal().toString()
      : false;

  const isMock = video.id < BigInt(0);

  const paletteIdx =
    Number(video.id < 0 ? -video.id - BigInt(1) : video.id) %
    GRADIENT_PALETTES.length;
  const palette = GRADIENT_PALETTES[paletteIdx];

  // IntersectionObserver auto-play
  useEffect(() => {
    const el = videoRef.current;
    if (!el || !videoUrl) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.play().catch(() => {});
        } else {
          el.pause();
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [videoUrl]);

  const handleLike = async () => {
    if (!identity) {
      toast.error("Sign in to like videos");
      return;
    }
    if (isMock) {
      toast.success("Liked! (demo)");
      return;
    }
    await likeMutation.mutateAsync(video.id);
  };

  const handleDislike = async () => {
    if (!identity) {
      toast.error("Sign in to dislike videos");
      return;
    }
    if (isMock) {
      toast.success("Disliked! (demo)");
      return;
    }
    await dislikeMutation.mutateAsync(video.id);
  };

  const handleDelete = async () => {
    if (isMock) {
      toast.error("Cannot delete demo videos");
      return;
    }
    await deleteMutation.mutateAsync(video.id);
    toast.success("Video deleted");
  };

  const handleShare = () => {
    const url = `${window.location.origin}?video=${video.id}`;
    navigator.clipboard.writeText(url);
    toast.success("Link copied!");
  };

  const handleDownload = () => {
    if (!videoUrl) {
      toast.error("No video to download");
      return;
    }
    const a = document.createElement("a");
    a.href = videoUrl;
    a.download = `${video.title}.mp4`;
    a.click();
  };

  const formatCount = (n: bigint) => {
    const num = Number(n);
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
    return String(num);
  };

  const cardHeight = size === "featured" ? "h-[520px]" : "h-[400px]";

  return (
    <div
      className={`relative rounded-2xl overflow-hidden card-glow bg-card transition-all duration-300 group ${cardHeight} flex flex-col`}
      data-ocid="feed.item.1"
    >
      {/* Video area */}
      <div className="relative flex-1 overflow-hidden">
        {video.status === VideoStatus.generating && (
          <div className="absolute inset-0 pulse-gradient flex flex-col items-center justify-center gap-3">
            <div className="w-10 h-10 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
            <span className="text-sm font-medium gradient-text">
              Generating...
            </span>
          </div>
        )}

        {video.status === VideoStatus.failed && (
          <div
            className={`absolute inset-0 bg-gradient-to-br ${palette} flex items-center justify-center`}
          >
            <div className="text-center px-4">
              <div className="text-4xl font-black text-red-400 drop-shadow-lg">
                Failed!
              </div>
              <div className="text-xs text-red-300/70 mt-1">
                Generation failed
              </div>
            </div>
          </div>
        )}

        {video.status === VideoStatus.copyrighted && (
          <div
            className={`absolute inset-0 bg-gradient-to-br ${palette} flex items-center justify-center`}
          >
            <div className="text-center px-4">
              <div className="text-lg font-bold text-amber-400 drop-shadow-lg leading-snug">
                This video is copyrighted.
              </div>
              <div className="text-sm text-amber-300/80 mt-1">
                Read our{" "}
                <a
                  href="https://caffeine.ai/tos"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  ToS
                </a>{" "}
                to continue.
              </div>
            </div>
          </div>
        )}

        {video.status === VideoStatus.success && (
          <div className={`absolute inset-0 bg-gradient-to-br ${palette}`}>
            {videoUrl ? (
              <video
                ref={videoRef}
                src={videoUrl}
                className="absolute inset-0 w-full h-full object-cover"
                loop
                muted
                playsInline
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center opacity-30 group-hover:opacity-60 transition-opacity">
                <Play className="w-16 h-16 text-white" fill="white" />
              </div>
            )}
          </div>
        )}

        {/* Gradient fade at bottom */}
        <div className="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-card to-transparent pointer-events-none" />
      </div>

      {/* Info */}
      <div className="px-3 pb-3 pt-2 shrink-0">
        <p className="text-sm font-semibold text-foreground line-clamp-1">
          {video.title}
        </p>
        <p className="text-xs text-muted-foreground mt-0.5">
          {isMock
            ? "@aira_community"
            : `@${video.owner.toString().slice(0, 8)}...`}
        </p>
      </div>

      {/* Action rail */}
      <div
        className={`absolute right-2 top-1/2 -translate-y-1/2 flex flex-col items-center gap-2 transition-opacity duration-200 ${
          size === "featured"
            ? "opacity-100"
            : "opacity-0 group-hover:opacity-100"
        }`}
      >
        <ActionBtn
          icon={<Heart className="w-5 h-5" />}
          count={formatCount(video.likes)}
          onClick={handleLike}
        />
        <ActionBtn
          icon={<ThumbsDown className="w-5 h-5" />}
          count={formatCount(video.dislikes)}
          onClick={handleDislike}
        />
        <ActionBtn
          icon={<MessageCircle className="w-5 h-5" />}
          count={String(video.comments.length)}
          onClick={() => onComment(video)}
        />
        <ActionBtn
          icon={<Share2 className="w-5 h-5" />}
          onClick={handleShare}
        />
        <ActionBtn
          icon={<Download className="w-5 h-5" />}
          onClick={handleDownload}
        />
        {isOwner && (
          <ActionBtn
            icon={<Trash2 className="w-5 h-5 text-red-400" />}
            onClick={handleDelete}
            className="text-red-400"
          />
        )}
      </div>
    </div>
  );
}

function ActionBtn({
  icon,
  count,
  onClick,
  className = "",
}: {
  icon: React.ReactNode;
  count?: string;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-center gap-0.5 p-1.5 rounded-xl bg-black/40 backdrop-blur-sm hover:bg-black/60 transition-colors text-white ${className}`}
    >
      {icon}
      {count !== undefined && (
        <span className="text-[10px] font-medium">{count}</span>
      )}
    </button>
  );
}
