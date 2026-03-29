import { Button } from "@/components/ui/button";
import { Sparkles, Zap } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import type { Video } from "../backend";
import CommentDrawer from "../components/CommentDrawer";
import VideoCard from "../components/VideoCard";
import { useGetVideoFeed } from "../hooks/useQueries";

interface HomeProps {
  searchQuery: string;
  onNavigate: (page: "home" | "create" | "discover" | "library") => void;
}

export default function Home({ searchQuery, onNavigate }: HomeProps) {
  const [commentVideo, setCommentVideo] = useState<Video | null>(null);
  const { data: videos = [], isLoading } = useGetVideoFeed();

  const filtered = searchQuery
    ? videos.filter(
        (v) =>
          v.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          v.prompt.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : videos;

  const featured = filtered.slice(0, 2);
  const rest = filtered.slice(2);

  return (
    <main className="max-w-[1120px] mx-auto px-6 pb-16">
      {/* Hero */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="py-16 text-center"
      >
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-accent border border-border text-sm text-muted-foreground mb-6">
          <Zap className="w-3.5 h-3.5 text-violet-400" />
          AI-powered video generation with Replicate
        </div>
        <h1 className="text-5xl font-bold mb-4">
          <span className="gradient-text">Generate Your</span>
          <br />
          <span className="text-foreground">Next Video</span>
        </h1>
        <p className="text-muted-foreground text-lg mb-8 max-w-lg mx-auto">
          Transform your ideas into stunning AI videos in seconds. Join creators
          on Aira.
        </p>

        {/* Prompt composer */}
        <div
          className="gradient-border rounded-2xl p-5 max-w-2xl mx-auto bg-card"
          data-ocid="hero.panel"
        >
          <div className="flex gap-3 items-start">
            <textarea
              placeholder="Describe your video... e.g. 'A cyberpunk city at night with neon rain'"
              rows={3}
              readOnly
              onClick={() => onNavigate("create")}
              onKeyDown={(e) => {
                if (e.key === "Enter") onNavigate("create");
              }}
              className="flex-1 bg-transparent text-sm text-muted-foreground placeholder-muted-foreground/60 resize-none outline-none cursor-pointer"
            />
            <Button
              onClick={() => onNavigate("create")}
              data-ocid="hero.primary_button"
              className="gradient-btn border-0 text-white font-semibold rounded-xl px-6 shrink-0"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Generate
            </Button>
          </div>
        </div>
      </motion.section>

      {/* Featured row */}
      {!isLoading && featured.length > 0 && (
        <section className="mb-8">
          <h2 className="text-lg font-semibold mb-4 text-muted-foreground">
            ✨ Featured
          </h2>
          <div className="grid grid-cols-2 gap-4">
            {featured.map((video, i) => (
              <motion.div
                key={String(video.id)}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1, duration: 0.4 }}
              >
                <VideoCard
                  video={video}
                  onComment={setCommentVideo}
                  size="featured"
                />
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* Main grid */}
      {!isLoading && rest.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-4 text-muted-foreground">
            🔥 Live Feed
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {rest.map((video, i) => (
              <motion.div
                key={String(video.id)}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07, duration: 0.4 }}
              >
                <VideoCard video={video} onComment={setCommentVideo} />
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {isLoading && (
        <div className="grid grid-cols-3 gap-4 mt-4">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-[400px] rounded-2xl bg-card animate-pulse"
              data-ocid="feed.loading_state"
            />
          ))}
        </div>
      )}

      {!isLoading && videos.length === 0 && (
        <div className="text-center py-24" data-ocid="feed.empty_state">
          <Sparkles className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="text-xl font-semibold mb-2">No videos yet</h3>
          <p className="text-muted-foreground mb-6">
            Be the first to create and publish a video!
          </p>
          <Button
            onClick={() => onNavigate("create")}
            data-ocid="feed.create.primary_button"
            className="gradient-btn border-0 text-white"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            Create First Video
          </Button>
        </div>
      )}

      <CommentDrawer
        video={commentVideo}
        onClose={() => setCommentVideo(null)}
      />
    </main>
  );
}
