# Aira

## Current State
New project. No existing files.

## Requested Changes (Diff)

### Add
- Real video upload and storage (blob-storage)
- Live public feed showing all uploaded/generated videos in a scrollable shorts-style UI
- AI video generation via HTTP outcall to Replicate API (Stable Video Diffusion or similar model)
- User authentication (authorization component)
- Video metadata: title, prompt, creator, likes, dislikes, comments, timestamp
- Like/dislike, comment, share, download actions per video
- Delete own videos
- Publish to feed after generation or upload
- Error messages: "Failed!" for general errors, "This video is copyrighted. Read our ToS to continue." for copyright violations
- AI generation status polling (Replicate jobs are async)
- API key stored as a backend config variable

### Modify
N/A

### Remove
N/A

## Implementation Plan
1. Backend: video metadata store, like/dislike/comment handlers, AI generation job trigger + poll via http-outcalls to Replicate, blob-storage for video files, authorization for user identity
2. Frontend: shorts-style vertical feed, video player with overlay controls, create/generate modal, upload flow, comment drawer, profile area
