import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, SlidersHorizontal } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import type { Video } from "../backend";
import { VideoStatus } from "../backend";
import CommentDrawer from "../components/CommentDrawer";
import VideoCard from "../components/VideoCard";
import { MOCK_VIDEOS } from "../data/mockVideos";
import { useGetVideoFeed } from "../hooks/useQueries";

const FILTERS = ["All", "Success", "Trending", "New", "Failed", "Copyrighted"];

export default function Discover() {
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [commentVideo, setCommentVideo] = useState<Video | null>(null);
  const { data: liveVideos = [] } = useGetVideoFeed();

  const allVideos = [...liveVideos, ...MOCK_VIDEOS];

  const filtered = allVideos.filter((v) => {
    const matchSearch =
      !search ||
      v.title.toLowerCase().includes(search.toLowerCase()) ||
      v.prompt.toLowerCase().includes(search.toLowerCase());
    const matchFilter =
      activeFilter === "All" ||
      (activeFilter === "Success" && v.status === VideoStatus.success) ||
      (activeFilter === "Failed" && v.status === VideoStatus.failed) ||
      (activeFilter === "Copyrighted" &&
        v.status === VideoStatus.copyrighted) ||
      (activeFilter === "Trending" && Number(v.likes) > 1000) ||
      (activeFilter === "New" &&
        Date.now() - Number(v.timestamp) < 86400000 * 2);
    return matchSearch && matchFilter;
  });

  return (
    <main className="max-w-[1120px] mx-auto px-6 pb-16">
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="py-10"
      >
        <h1 className="text-3xl font-bold mb-2">
          <span className="gradient-text">Discover</span>
        </h1>
        <p className="text-muted-foreground mb-6">
          Explore AI videos from the community
        </p>

        {/* Search + Filter */}
        <div className="flex gap-3 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search videos..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              data-ocid="discover.search_input"
              className="pl-9 bg-accent border-border rounded-full"
            />
          </div>
          <Button
            variant="outline"
            className="border-border gap-2"
            data-ocid="discover.filter.button"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filter
          </Button>
        </div>

        {/* Filter chips */}
        <div className="flex gap-2 flex-wrap mb-8">
          {FILTERS.map((f) => (
            <button
              type="button"
              key={f}
              onClick={() => setActiveFilter(f)}
              data-ocid="discover.filter.tab"
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors border ${
                activeFilter === f
                  ? "gradient-btn text-white border-transparent"
                  : "border-border text-muted-foreground hover:text-foreground hover:bg-accent"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Grid */}
        {filtered.length === 0 ? (
          <div
            className="text-center py-20 text-muted-foreground"
            data-ocid="discover.empty_state"
          >
            <Search className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No videos found matching your search.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {filtered.map((video, i) => (
              <motion.div
                key={String(video.id)}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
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
