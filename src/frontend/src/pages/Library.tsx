import { Button } from "@/components/ui/button";
import { Film, Library as LibraryIcon, Plus } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import type { Video } from "../backend";
import CommentDrawer from "../components/CommentDrawer";
import VideoCard from "../components/VideoCard";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { useGetMyVideos } from "../hooks/useQueries";

interface LibraryProps {
  onNavigate: (page: "home" | "create" | "discover" | "library") => void;
}

export default function Library({ onNavigate }: LibraryProps) {
  const { identity } = useInternetIdentity();
  const [commentVideo, setCommentVideo] = useState<Video | null>(null);
  const { data: videos = [], isLoading } = useGetMyVideos();

  if (!identity) {
    return (
      <main className="max-w-[1120px] mx-auto px-6 pb-16">
        <div className="flex flex-col items-center justify-center py-32 text-center">
          <LibraryIcon className="w-16 h-16 text-muted-foreground/30 mb-4" />
          <h2 className="text-2xl font-bold mb-2">Your Library</h2>
          <p className="text-muted-foreground mb-6">
            Sign in to view your generated videos
          </p>
          <Button
            className="gradient-btn border-0 text-white"
            data-ocid="library.signin.button"
          >
            Sign In to Continue
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-[1120px] mx-auto px-6 pb-16">
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="py-10"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold">
              <span className="gradient-text">My Library</span>
            </h1>
            <p className="text-muted-foreground mt-1">
              {videos.length} video{videos.length !== 1 ? "s" : ""}
            </p>
          </div>
          <Button
            onClick={() => onNavigate("create")}
            data-ocid="library.create.button"
            className="gradient-btn border-0 text-white font-semibold gap-2"
          >
            <Plus className="w-4 h-4" />
            New Video
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-3 gap-4">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-[400px] rounded-2xl bg-card animate-pulse"
                data-ocid="library.loading_state"
              />
            ))}
          </div>
        ) : videos.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center py-24 text-center"
            data-ocid="library.empty_state"
          >
            <Film className="w-16 h-16 text-muted-foreground/30 mb-4" />
            <h3 className="text-xl font-semibold mb-2">No videos yet</h3>
            <p className="text-muted-foreground mb-6">
              Start creating your first AI video
            </p>
            <Button
              onClick={() => onNavigate("create")}
              data-ocid="library.create_first.button"
              className="gradient-btn border-0 text-white"
            >
              <Plus className="w-4 h-4 mr-2" /> Create Video
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {videos.map((video, i) => (
              <motion.div
                key={String(video.id)}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07 }}
              >
                <VideoCard video={video} onComment={setCommentVideo} />
              </motion.div>
            ))}
          </div>
        )}
      </motion.section>

      <CommentDrawer
        video={commentVideo}
        onClose={() => setCommentVideo(null)}
      />
    </main>
  );
}
