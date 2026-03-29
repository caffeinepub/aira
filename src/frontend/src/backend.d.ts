import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface Video {
    id: bigint;
    status: VideoStatus;
    title: string;
    owner: Principal;
    likes: bigint;
    timestamp: bigint;
    blobId?: string;
    prompt: string;
    isPublic: boolean;
    comments: Array<Comment>;
    dislikes: bigint;
}
export interface Comment {
    id: bigint;
    text: string;
    authorName: string;
    author: Principal;
    timestamp: bigint;
    videoId: bigint;
}
export interface UserProfile {
    name: string;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export enum VideoStatus {
    generating = "generating",
    copyrighted = "copyrighted",
    success = "success",
    failed = "failed"
}
export interface backendInterface {
    addComment(videoId: bigint, text: string, authorName: string): Promise<void>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    createVideo(prompt: string, title: string): Promise<bigint>;
    deleteVideo(videoId: bigint): Promise<void>;
    dislikeVideo(videoId: bigint): Promise<void>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getMyVideos(): Promise<Array<Video>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    getVideo(videoId: bigint): Promise<Video>;
    getVideoComments(videoId: bigint): Promise<Array<Comment>>;
    getVideoFeed(): Promise<Array<Video>>;
    isCallerAdmin(): Promise<boolean>;
    likeVideo(videoId: bigint): Promise<void>;
    publishVideo(videoId: bigint): Promise<void>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    updateVideoStatus(videoId: bigint, status: VideoStatus, blobId: string | null): Promise<void>;
}
