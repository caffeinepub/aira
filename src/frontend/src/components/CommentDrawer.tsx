import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { MessageCircle, Send, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import type { Video } from "../backend";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useAddComment,
  useGetCallerUserProfile,
  useGetVideoComments,
} from "../hooks/useQueries";

interface CommentDrawerProps {
  video: Video | null;
  onClose: () => void;
}

function formatTime(timestamp: bigint): string {
  const ms = Number(timestamp);
  const diff = Date.now() - ms;
  if (diff < 60000) return "just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}

export default function CommentDrawer({ video, onClose }: CommentDrawerProps) {
  const { identity } = useInternetIdentity();
  const [text, setText] = useState("");
  const isMock = video && video.id < BigInt(0);
  const { data: comments = [], isLoading } = useGetVideoComments(
    isMock ? null : (video?.id ?? null),
  );
  const addCommentMutation = useAddComment();
  const { data: profile } = useGetCallerUserProfile();

  const allComments = isMock ? (video?.comments ?? []) : comments;

  const handleSend = async () => {
    if (!text.trim()) return;
    if (!identity) {
      toast.error("Sign in to comment");
      return;
    }
    if (isMock) {
      toast.success("Comment added! (demo)");
      setText("");
      return;
    }
    if (!video) return;
    await addCommentMutation.mutateAsync({
      videoId: video.id,
      text: text.trim(),
      authorName: profile?.name ?? "Anonymous",
    });
    setText("");
  };

  return (
    <AnimatePresence>
      {video && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 z-40"
            onClick={onClose}
          />
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-sm bg-card border-l border-border z-50 flex flex-col"
            data-ocid="comments.panel"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-muted-foreground" />
                <span className="font-semibold">
                  {allComments.length} Comments
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1 rounded-lg hover:bg-accent transition-colors"
                data-ocid="comments.close_button"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Video title */}
            <div className="px-4 py-3 border-b border-border">
              <p className="text-sm font-medium line-clamp-2">{video.title}</p>
            </div>

            {/* Comments list */}
            <ScrollArea className="flex-1 px-4 py-2">
              {isLoading ? (
                <div
                  className="flex items-center justify-center h-20 text-muted-foreground text-sm"
                  data-ocid="comments.loading_state"
                >
                  Loading comments...
                </div>
              ) : allComments.length === 0 ? (
                <div
                  className="flex flex-col items-center justify-center h-24 text-muted-foreground"
                  data-ocid="comments.empty_state"
                >
                  <MessageCircle className="w-8 h-8 mb-2 opacity-40" />
                  <p className="text-sm">No comments yet. Be first!</p>
                </div>
              ) : (
                <div className="space-y-4 py-2">
                  {allComments.map((c, i) => (
                    <div
                      key={String(c.id)}
                      className="flex gap-3"
                      data-ocid={`comments.item.${i + 1}`}
                    >
                      <div className="w-8 h-8 rounded-full gradient-btn flex items-center justify-center text-white text-xs font-bold shrink-0">
                        {c.authorName.slice(0, 1).toUpperCase()}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-semibold">
                            {c.authorName}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {formatTime(c.timestamp)}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-0.5">
                          {c.text}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>

            {/* Input */}
            <div className="p-4 border-t border-border">
              {identity ? (
                <div className="flex gap-2">
                  <Textarea
                    placeholder="Add a comment..."
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    rows={2}
                    data-ocid="comments.textarea"
                    className="resize-none text-sm bg-accent border-border"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                  />
                  <Button
                    onClick={handleSend}
                    disabled={!text.trim() || addCommentMutation.isPending}
                    data-ocid="comments.submit_button"
                    className="gradient-btn border-0 text-white self-end shrink-0"
                    size="sm"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-2">
                  <span className="gradient-text font-medium cursor-pointer">
                    Sign in
                  </span>{" "}
                  to comment
                </p>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
