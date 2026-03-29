import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Key,
  ShieldAlert,
  Sparkles,
  Upload,
  XCircle,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { VideoStatus } from "../backend";
import { useActor } from "../hooks/useActor";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useCreateVideo,
  usePublishVideo,
  useUpdateVideoStatus,
} from "../hooks/useQueries";
import { useStorageClient } from "../hooks/useStorageClient";

const STATUS_MESSAGES = [
  "Sending to Replicate...",
  "Rendering frames...",
  "Processing video...",
  "Finalizing output...",
  "Uploading to Aira...",
];

const REPLICATE_API_KEY_KEY = "aira_replicate_api_key";

type GenerationResult = {
  videoId: bigint;
  status: VideoStatus.success | VideoStatus.failed | VideoStatus.copyrighted;
  videoUrl?: string;
};

async function pollPrediction(
  predictionUrl: string,
  apiKey: string,
  onProgress: (msg: string, pct: number) => void,
): Promise<{
  status: "succeeded" | "failed" | "canceled";
  output?: string[];
  error?: string;
}> {
  let attempts = 0;
  const maxAttempts = 120; // 4 min max
  while (attempts < maxAttempts) {
    await new Promise((r) => setTimeout(r, 2000));
    attempts++;
    const resp = await fetch(predictionUrl, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!resp.ok) throw new Error(`Poll failed: ${resp.status}`);
    const data = await resp.json();
    const pct = Math.min(20 + (attempts / maxAttempts) * 65, 85);
    if (data.status === "processing" || data.status === "starting") {
      onProgress("Rendering frames...", pct);
    } else if (data.status === "succeeded") {
      return data;
    } else if (data.status === "failed" || data.status === "canceled") {
      return data;
    }
  }
  throw new Error("Timed out waiting for generation");
}

export default function Create() {
  const { identity, login } = useInternetIdentity();
  const { actor } = useActor();
  const storageClient = useStorageClient();

  // AI Generate state
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [apiKey, setApiKey] = useState(
    () => localStorage.getItem(REPLICATE_API_KEY_KEY) ?? "",
  );
  const [showApiKey, setShowApiKey] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState("");
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [published, setPublished] = useState(false);

  // Upload state
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadDone, setUploadDone] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const createVideoMutation = useCreateVideo();
  const updateStatusMutation = useUpdateVideoStatus();
  const publishMutation = usePublishVideo();

  if (!identity) {
    return (
      <main className="max-w-[1120px] mx-auto px-6 pb-16">
        <div className="flex flex-col items-center justify-center py-32 text-center">
          <Sparkles className="w-16 h-16 text-violet-400/50 mb-4" />
          <h2 className="text-2xl font-bold mb-2">Create AI Videos</h2>
          <p className="text-muted-foreground mb-6">
            Sign in to start generating stunning AI videos
          </p>
          <Button
            onClick={login}
            data-ocid="create.signin.button"
            className="gradient-btn border-0 text-white font-semibold px-8"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            Sign In to Create
          </Button>
        </div>
      </main>
    );
  }

  const handleSaveApiKey = () => {
    localStorage.setItem(REPLICATE_API_KEY_KEY, apiKey);
    toast.success("API key saved");
  };

  const handleGenerate = async () => {
    if (!title.trim() || !prompt.trim()) {
      toast.error("Please fill in the title and prompt");
      return;
    }
    if (!apiKey.trim()) {
      toast.error("Please enter your Replicate API key");
      return;
    }
    if (!actor || !storageClient) {
      toast.error("Not connected to backend. Please wait and try again.");
      return;
    }

    setIsGenerating(true);
    setProgress(5);
    setResult(null);
    setPublished(false);
    setStatusMsg(STATUS_MESSAGES[0]);

    let videoId: bigint;
    try {
      videoId = await createVideoMutation.mutateAsync({ prompt, title });
    } catch {
      toast.error("Failed to create video entry");
      setIsGenerating(false);
      return;
    }

    try {
      // Start Replicate prediction
      setStatusMsg("Sending to Replicate...");
      setProgress(10);
      const startResp = await fetch(
        "https://api.replicate.com/v1/models/minimax/video-01/predictions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            Prefer: "wait",
          },
          body: JSON.stringify({ input: { prompt } }),
        },
      );

      if (!startResp.ok) {
        const errBody = await startResp.text();
        const isCopyright =
          errBody.toLowerCase().includes("copyright") ||
          errBody.toLowerCase().includes("copyrighted");
        if (isCopyright) {
          await updateStatusMutation.mutateAsync({
            videoId,
            status: VideoStatus.copyrighted,
            blobId: null,
          });
          setResult({ videoId, status: VideoStatus.copyrighted });
        } else {
          await updateStatusMutation.mutateAsync({
            videoId,
            status: VideoStatus.failed,
            blobId: null,
          });
          setResult({ videoId, status: VideoStatus.failed });
        }
        setIsGenerating(false);
        return;
      }

      const startData = await startResp.json();

      // If not instantly done, poll
      let finalData = startData;
      if (startData.status !== "succeeded" && startData.status !== "failed") {
        const pollUrl = startData.urls?.get;
        if (!pollUrl) throw new Error("No poll URL in response");
        finalData = await pollPrediction(pollUrl, apiKey, (msg, pct) => {
          setStatusMsg(msg);
          setProgress(pct);
        });
      }

      if (finalData.status !== "succeeded" || !finalData.output?.length) {
        const errMsg: string = finalData.error ?? "";
        const isCopyright =
          errMsg.toLowerCase().includes("copyright") ||
          errMsg.toLowerCase().includes("copyrighted");
        await updateStatusMutation.mutateAsync({
          videoId,
          status: isCopyright ? VideoStatus.copyrighted : VideoStatus.failed,
          blobId: null,
        });
        setResult({
          videoId,
          status: isCopyright ? VideoStatus.copyrighted : VideoStatus.failed,
        });
        setIsGenerating(false);
        return;
      }

      // Download and upload video
      setStatusMsg("Downloading generated video...");
      setProgress(86);
      const outputUrl: string = Array.isArray(finalData.output)
        ? finalData.output[0]
        : finalData.output;
      const videoResp = await fetch(outputUrl);
      if (!videoResp.ok) throw new Error("Failed to download generated video");
      const videoBytes = new Uint8Array(await videoResp.arrayBuffer());

      setStatusMsg("Uploading to Aira...");
      setProgress(90);
      const { hash } = await storageClient.putFile(videoBytes, (pct) => {
        setProgress(90 + pct * 0.09);
      });
      const blobId = `!caf!${hash}`;

      setProgress(100);
      setStatusMsg("Done!");

      await updateStatusMutation.mutateAsync({
        videoId,
        status: VideoStatus.success,
        blobId,
      });
      setResult({ videoId, status: VideoStatus.success, videoUrl: outputUrl });
    } catch (e: any) {
      const msg: string = e?.message ?? String(e);
      const isCopyright =
        msg.toLowerCase().includes("copyright") ||
        msg.toLowerCase().includes("copyrighted");
      try {
        await updateStatusMutation.mutateAsync({
          videoId: videoId!,
          status: isCopyright ? VideoStatus.copyrighted : VideoStatus.failed,
          blobId: null,
        });
      } catch {}
      setResult({
        videoId: videoId!,
        status: isCopyright ? VideoStatus.copyrighted : VideoStatus.failed,
      });
      toast.error(isCopyright ? "This video is copyrighted." : "Failed!");
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePublish = async () => {
    if (!result) return;
    await publishMutation.mutateAsync(result.videoId);
    setPublished(true);
    toast.success("Video published to the feed!");
  };

  const handleReset = () => {
    setResult(null);
    setProgress(0);
    setStatusMsg("");
    setPublished(false);
    setTitle("");
    setPrompt("");
  };

  const handleUpload = async () => {
    if (!uploadTitle.trim() || !uploadFile) {
      toast.error("Please provide a title and select a video file");
      return;
    }
    if (!actor || !storageClient) {
      toast.error("Not connected. Please wait.");
      return;
    }

    setIsUploading(true);
    setUploadProgress(5);
    setUploadDone(false);

    try {
      const videoId = await createVideoMutation.mutateAsync({
        prompt: `Uploaded: ${uploadTitle}`,
        title: uploadTitle,
      });

      setUploadProgress(15);
      const bytes = new Uint8Array(await uploadFile.arrayBuffer());
      const { hash } = await storageClient.putFile(bytes, (pct) => {
        setUploadProgress(15 + pct * 0.8);
      });
      const blobId = `!caf!${hash}`;

      setUploadProgress(95);
      await updateStatusMutation.mutateAsync({
        videoId,
        status: VideoStatus.success,
        blobId,
      });
      await publishMutation.mutateAsync(videoId);
      setUploadProgress(100);
      setUploadDone(true);
      toast.success("Video uploaded and published!");
    } catch (e: any) {
      toast.error(e?.message ?? "Upload failed");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <main className="max-w-[1120px] mx-auto px-6 pb-16">
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="py-10"
      >
        <div className="max-w-2xl mx-auto">
          <h1 className="text-3xl font-bold mb-2">
            <span className="gradient-text">Create Video</span>
          </h1>
          <p className="text-muted-foreground mb-8">
            Generate with AI or upload your own video
          </p>

          <Tabs defaultValue="generate" data-ocid="create.tabs">
            <TabsList className="bg-accent border border-border mb-6 w-full">
              <TabsTrigger
                value="generate"
                className="flex-1"
                data-ocid="create.generate.tab"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                AI Generate
              </TabsTrigger>
              <TabsTrigger
                value="upload"
                className="flex-1"
                data-ocid="create.upload.tab"
              >
                <Upload className="w-4 h-4 mr-2" />
                Upload Video
              </TabsTrigger>
            </TabsList>

            {/* AI Generate Tab */}
            <TabsContent value="generate">
              <div className="space-y-5 gradient-border rounded-2xl p-6 bg-card">
                {/* API Key */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label
                      htmlFor="api-key"
                      className="flex items-center gap-1.5"
                    >
                      <Key className="w-3.5 h-3.5" />
                      Replicate API Key
                    </Label>
                    <a
                      href="https://replicate.com/account/api-tokens"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-muted-foreground hover:text-foreground underline"
                    >
                      Get key →
                    </a>
                  </div>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Input
                        id="api-key"
                        type={showApiKey ? "text" : "password"}
                        placeholder="r8_..."
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                        data-ocid="create.apikey.input"
                        className="bg-accent border-border pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKey((p) => !p)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showApiKey ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleSaveApiKey}
                      data-ocid="create.apikey.save_button"
                      className="border-border shrink-0"
                    >
                      Save
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Your key is stored locally and never sent to our servers.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="video-title">Title</Label>
                  <Input
                    id="video-title"
                    placeholder="Give your video a title..."
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    disabled={isGenerating}
                    data-ocid="create.title.input"
                    className="bg-accent border-border"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="video-prompt">Prompt</Label>
                  <Textarea
                    id="video-prompt"
                    placeholder="Describe your video in detail... e.g. A cinematic shot of a cyberpunk city at night with neon rain falling"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    disabled={isGenerating}
                    rows={5}
                    data-ocid="create.prompt.textarea"
                    className="bg-accent border-border resize-none"
                  />
                </div>

                <Button
                  onClick={handleGenerate}
                  disabled={
                    isGenerating ||
                    !title.trim() ||
                    !prompt.trim() ||
                    !apiKey.trim()
                  }
                  data-ocid="create.generate.primary_button"
                  className="w-full gradient-btn border-0 text-white font-semibold h-11 text-base"
                >
                  {isGenerating ? (
                    <>
                      <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin mr-2" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      Generate with Replicate
                    </>
                  )}
                </Button>

                <AnimatePresence>
                  {isGenerating && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="space-y-2"
                      data-ocid="create.generation.loading_state"
                    >
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                          {statusMsg}
                        </span>
                        <span className="text-muted-foreground">
                          {Math.round(progress)}%
                        </span>
                      </div>
                      <Progress value={progress} className="h-2" />
                    </motion.div>
                  )}
                </AnimatePresence>

                <AnimatePresence>
                  {result && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="rounded-xl border border-border p-4 space-y-3"
                      data-ocid="create.result.panel"
                    >
                      {result.status === VideoStatus.success && (
                        <>
                          <div
                            className="flex items-center gap-2"
                            data-ocid="create.result.success_state"
                          >
                            <CheckCircle2 className="w-5 h-5 text-green-400" />
                            <span className="font-semibold text-green-400">
                              Video Generated!
                            </span>
                            <Badge
                              variant="outline"
                              className="ml-auto border-green-500/30 text-green-400"
                            >
                              Success
                            </Badge>
                          </div>
                          {result.videoUrl && (
                            <video
                              src={result.videoUrl}
                              controls
                              className="w-full rounded-lg max-h-48 object-contain bg-black"
                            >
                              <track kind="captions" />
                            </video>
                          )}
                          {!published ? (
                            <div className="flex gap-2">
                              <Button
                                onClick={handlePublish}
                                disabled={publishMutation.isPending}
                                data-ocid="create.publish.primary_button"
                                className="gradient-btn border-0 text-white font-semibold flex-1 gap-2"
                              >
                                <Globe className="w-4 h-4" />
                                {publishMutation.isPending
                                  ? "Publishing..."
                                  : "Publish to Feed"}
                              </Button>
                              <Button
                                variant="outline"
                                onClick={handleReset}
                                data-ocid="create.new.secondary_button"
                                className="border-border"
                              >
                                New Video
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 text-green-400">
                              <CheckCircle2 className="w-4 h-4" />
                              <span className="text-sm font-medium">
                                Published to the feed!
                              </span>
                              <Button
                                variant="outline"
                                onClick={handleReset}
                                size="sm"
                                data-ocid="create.another.button"
                                className="ml-auto border-border text-xs"
                              >
                                Create Another
                              </Button>
                            </div>
                          )}
                        </>
                      )}

                      {result.status === VideoStatus.failed && (
                        <>
                          <div
                            className="flex items-center gap-2"
                            data-ocid="create.result.error_state"
                          >
                            <XCircle className="w-5 h-5 text-red-400" />
                            <span className="font-black text-2xl text-red-400">
                              Failed!
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            Generation failed. Try refining your prompt.
                          </p>
                          <Button
                            variant="outline"
                            onClick={handleReset}
                            data-ocid="create.retry.button"
                            className="border-border w-full"
                          >
                            Try Again
                          </Button>
                        </>
                      )}

                      {result.status === VideoStatus.copyrighted && (
                        <>
                          <div
                            className="flex items-center gap-2"
                            data-ocid="create.result.error_state"
                          >
                            <ShieldAlert className="w-5 h-5 text-amber-400" />
                            <span className="font-semibold text-amber-400">
                              Copyright Detected
                            </span>
                          </div>
                          <p className="text-sm text-amber-300/80">
                            This video is copyrighted. Read our{" "}
                            <a
                              href="https://caffeine.ai/tos"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline hover:text-amber-200"
                            >
                              ToS
                            </a>{" "}
                            to continue.
                          </p>
                          <Button
                            variant="outline"
                            onClick={handleReset}
                            data-ocid="create.retry.button"
                            className="border-border w-full"
                          >
                            Try a Different Prompt
                          </Button>
                        </>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="mt-6 p-4 rounded-xl bg-accent/50 border border-border">
                <h3 className="text-sm font-semibold mb-2 text-muted-foreground">
                  💡 Prompt Tips
                </h3>
                <ul className="text-xs text-muted-foreground space-y-1">
                  <li>
                    • Be specific about lighting, mood, and camera movement
                  </li>
                  <li>
                    • Include style references like &ldquo;cinematic&rdquo;,
                    &ldquo;anime&rdquo;, or &ldquo;documentary&rdquo;
                  </li>
                  <li>• Describe the scene from start to finish</li>
                  <li>
                    • Avoid copyrighted characters, brands, or music references
                  </li>
                </ul>
              </div>
            </TabsContent>

            {/* Upload Tab */}
            <TabsContent value="upload">
              <div className="space-y-5 gradient-border rounded-2xl p-6 bg-card">
                <div className="space-y-2">
                  <Label htmlFor="upload-title">Title</Label>
                  <Input
                    id="upload-title"
                    placeholder="Give your video a title..."
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    disabled={isUploading}
                    data-ocid="upload.title.input"
                    className="bg-accent border-border"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Video File</Label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/mp4,video/webm,video/*"
                    className="hidden"
                    onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    data-ocid="upload.dropzone"
                    className="w-full border-2 border-dashed border-border rounded-xl p-8 flex flex-col items-center gap-3 hover:border-violet-500/50 hover:bg-accent/50 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Upload className="w-10 h-10 text-muted-foreground" />
                    {uploadFile ? (
                      <>
                        <span className="text-sm font-medium text-foreground">
                          {uploadFile.name}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {(uploadFile.size / 1024 / 1024).toFixed(1)} MB
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-sm font-medium text-muted-foreground">
                          Click to select a video file
                        </span>
                        <span className="text-xs text-muted-foreground">
                          MP4, WebM supported
                        </span>
                      </>
                    )}
                  </button>
                </div>

                {uploadFile && (
                  <video
                    src={URL.createObjectURL(uploadFile)}
                    controls
                    className="w-full rounded-xl max-h-48 object-contain bg-black"
                  >
                    <track kind="captions" />
                  </video>
                )}

                <Button
                  onClick={handleUpload}
                  disabled={isUploading || !uploadTitle.trim() || !uploadFile}
                  data-ocid="upload.submit_button"
                  className="w-full gradient-btn border-0 text-white font-semibold h-11 text-base"
                >
                  {isUploading ? (
                    <>
                      <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin mr-2" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" />
                      Upload & Publish
                    </>
                  )}
                </Button>

                <AnimatePresence>
                  {isUploading && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="space-y-2"
                      data-ocid="upload.loading_state"
                    >
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                          Uploading...
                        </span>
                        <span className="text-muted-foreground">
                          {Math.round(uploadProgress)}%
                        </span>
                      </div>
                      <Progress value={uploadProgress} className="h-2" />
                    </motion.div>
                  )}
                </AnimatePresence>

                <AnimatePresence>
                  {uploadDone && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="flex items-center gap-2 text-green-400 p-3 rounded-xl border border-green-500/20"
                      data-ocid="upload.success_state"
                    >
                      <CheckCircle2 className="w-5 h-5" />
                      <span className="font-semibold">
                        Published to the feed!
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setUploadDone(false);
                          setUploadFile(null);
                          setUploadTitle("");
                        }}
                        className="ml-auto border-border text-xs"
                      >
                        Upload Another
                      </Button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </motion.section>
    </main>
  );
}
