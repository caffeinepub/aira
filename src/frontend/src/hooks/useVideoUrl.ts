import { useEffect, useState } from "react";
import { loadConfig } from "../config";

const SENTINEL = "!caf!";

async function buildBlobUrl(blobId: string): Promise<string> {
  const config = await loadConfig();
  const hash = blobId.startsWith(SENTINEL)
    ? blobId.substring(SENTINEL.length)
    : blobId;
  return `${config.storage_gateway_url}/v1/blob/?blob_hash=${encodeURIComponent(hash)}&owner_id=${encodeURIComponent(config.backend_canister_id)}&project_id=${encodeURIComponent(config.project_id)}`;
}

export function useVideoUrl(blobId: string | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!blobId) {
      setUrl(null);
      return;
    }
    buildBlobUrl(blobId)
      .then(setUrl)
      .catch(() => setUrl(null));
  }, [blobId]);

  return url;
}

export { buildBlobUrl };
