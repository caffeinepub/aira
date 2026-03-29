import { Principal } from "@icp-sdk/core/principal";
import { VideoStatus } from "../backend";
import type { Video } from "../backend";

const ANON = Principal.anonymous();

export const MOCK_VIDEOS: Video[] = [
  {
    id: BigInt(-1),
    title: "Neon City Timelapse at Midnight",
    prompt:
      "A breathtaking timelapse of a futuristic neon-lit city at midnight, rain-slicked streets reflecting purple and cyan light, cyberpunk aesthetic",
    status: VideoStatus.success,
    owner: ANON,
    likes: BigInt(2847),
    dislikes: BigInt(32),
    timestamp: BigInt(Date.now() - 86400000),
    blobId: undefined,
    isPublic: true,
    comments: [],
  },
  {
    id: BigInt(-2),
    title: "Ocean of Stars Dreamscape",
    prompt:
      "Slow drift through an infinite ocean of glowing stars, nebulas in violet and gold, a lone astronaut floating weightlessly",
    status: VideoStatus.success,
    owner: ANON,
    likes: BigInt(5192),
    dislikes: BigInt(18),
    timestamp: BigInt(Date.now() - 172800000),
    blobId: undefined,
    isPublic: true,
    comments: [
      {
        id: BigInt(1),
        videoId: BigInt(-2),
        author: ANON,
        authorName: "StarGazer42",
        text: "This is absolutely stunning! The colors are incredible.",
        timestamp: BigInt(Date.now() - 50000000),
      },
      {
        id: BigInt(2),
        videoId: BigInt(-2),
        author: ANON,
        authorName: "NebulaDreamer",
        text: "Best AI video I've ever seen. How did you get those star trails so smooth?",
        timestamp: BigInt(Date.now() - 30000000),
      },
    ],
  },
  {
    id: BigInt(-3),
    title: "Ancient Temple Discovery",
    prompt:
      "Jungle explorer discovering a hidden ancient temple, mossy stone walls, shafts of golden light through the canopy, Indiana Jones vibes",
    status: VideoStatus.failed,
    owner: ANON,
    likes: BigInt(0),
    dislikes: BigInt(0),
    timestamp: BigInt(Date.now() - 3600000),
    blobId: undefined,
    isPublic: true,
    comments: [],
  },
  {
    id: BigInt(-4),
    title: "Dragon Over Mountains",
    prompt:
      "Epic dragon soaring over snow-capped mountain peaks at sunrise, scales shimmering gold and crimson, clouds parting in its wake",
    status: VideoStatus.success,
    owner: ANON,
    likes: BigInt(9341),
    dislikes: BigInt(67),
    timestamp: BigInt(Date.now() - 259200000),
    blobId: undefined,
    isPublic: true,
    comments: [
      {
        id: BigInt(3),
        videoId: BigInt(-4),
        author: ANON,
        authorName: "FantasyFan99",
        text: "That dragon looks so real! The scale detail is insane.",
        timestamp: BigInt(Date.now() - 100000000),
      },
    ],
  },
  {
    id: BigInt(-5),
    title: "Synthwave Sunrise Drive",
    prompt:
      "Driving through a neon synthwave desert highway at sunrise, retro 80s aesthetic, palm trees, pink and purple gradient sky",
    status: VideoStatus.copyrighted,
    owner: ANON,
    likes: BigInt(0),
    dislikes: BigInt(0),
    timestamp: BigInt(Date.now() - 7200000),
    blobId: undefined,
    isPublic: true,
    comments: [],
  },
  {
    id: BigInt(-6),
    title: "Underwater Bioluminescent Forest",
    prompt:
      "Gliding through an underwater forest of bioluminescent coral and jellyfish, deep ocean blue, ethereal glow pulsing to ambient music",
    status: VideoStatus.success,
    owner: ANON,
    likes: BigInt(3654),
    dislikes: BigInt(24),
    timestamp: BigInt(Date.now() - 432000000),
    blobId: undefined,
    isPublic: true,
    comments: [],
  },
];
