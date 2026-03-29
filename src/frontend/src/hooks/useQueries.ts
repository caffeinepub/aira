import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { VideoStatus } from "../backend";
import type { Comment, UserProfile, Video } from "../backend";
import { useActor } from "./useActor";

export function useGetVideoFeed() {
  const { actor, isFetching } = useActor();
  return useQuery<Video[]>({
    queryKey: ["videoFeed"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getVideoFeed();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30000, // auto-refresh every 30s
  });
}

export function useGetMyVideos() {
  const { actor, isFetching } = useActor();
  return useQuery<Video[]>({
    queryKey: ["myVideos"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getMyVideos();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetVideoComments(videoId: bigint | null) {
  const { actor, isFetching } = useActor();
  return useQuery<Comment[]>({
    queryKey: ["comments", videoId?.toString()],
    queryFn: async () => {
      if (!actor || videoId === null) return [];
      return actor.getVideoComments(videoId);
    },
    enabled: !!actor && !isFetching && videoId !== null,
  });
}

export function useGetCallerUserProfile() {
  const { actor, isFetching: actorFetching } = useActor();
  const query = useQuery<UserProfile | null>({
    queryKey: ["currentUserProfile"],
    queryFn: async () => {
      if (!actor) throw new Error("Actor not available");
      return actor.getCallerUserProfile();
    },
    enabled: !!actor && !actorFetching,
    retry: false,
  });
  return {
    ...query,
    isLoading: actorFetching || query.isLoading,
    isFetched: !!actor && query.isFetched,
  };
}

export function useLikeVideo() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (videoId: bigint) => actor!.likeVideo(videoId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["videoFeed"] });
      qc.invalidateQueries({ queryKey: ["myVideos"] });
    },
  });
}

export function useDislikeVideo() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (videoId: bigint) => actor!.dislikeVideo(videoId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["videoFeed"] });
      qc.invalidateQueries({ queryKey: ["myVideos"] });
    },
  });
}

export function useDeleteVideo() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (videoId: bigint) => actor!.deleteVideo(videoId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["videoFeed"] });
      qc.invalidateQueries({ queryKey: ["myVideos"] });
    },
  });
}

export function useAddComment() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      videoId,
      text,
      authorName,
    }: { videoId: bigint; text: string; authorName: string }) =>
      actor!.addComment(videoId, text, authorName),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["comments", vars.videoId.toString()] });
    },
  });
}

export function usePublishVideo() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (videoId: bigint) => actor!.publishVideo(videoId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["videoFeed"] });
      qc.invalidateQueries({ queryKey: ["myVideos"] });
    },
  });
}

export function useCreateVideo() {
  const { actor } = useActor();
  return useMutation({
    mutationFn: ({ prompt, title }: { prompt: string; title: string }) =>
      actor!.createVideo(prompt, title),
  });
}

export function useUpdateVideoStatus() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      videoId,
      status,
      blobId,
    }: { videoId: bigint; status: VideoStatus; blobId: string | null }) =>
      actor!.updateVideoStatus(videoId, status, blobId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["myVideos"] });
    },
  });
}

export function useSaveUserProfile() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (profile: UserProfile) => actor!.saveCallerUserProfile(profile),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["currentUserProfile"] });
    },
  });
}

export { VideoStatus };
