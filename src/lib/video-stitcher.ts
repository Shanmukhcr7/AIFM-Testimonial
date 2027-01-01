import { FFmpeg } from "@ffmpeg/ffmpeg";
import { toBlobURL } from "@ffmpeg/util";
import { getExtensionFromMimeType } from "./utils";

let ffmpegInstance: FFmpeg | null = null;
let loadPromise: Promise<FFmpeg> | null = null;

const CORE_BASE_URL = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd";

export async function getFFmpeg(): Promise<FFmpeg> {
  if (ffmpegInstance && ffmpegInstance.loaded) {
    return ffmpegInstance;
  }
  if (loadPromise) {
    return loadPromise;
  }

  loadPromise = (async () => {
    const ffmpeg = new FFmpeg();
    await ffmpeg.load({
      coreURL: await toBlobURL(`${CORE_BASE_URL}/ffmpeg-core.js`, "text/javascript"),
      wasmURL: await toBlobURL(`${CORE_BASE_URL}/ffmpeg-core.wasm`, "application/wasm"),
    });
    ffmpegInstance = ffmpeg;
    return ffmpeg;
  })();

  try {
    return await loadPromise;
  } catch (err) {
    loadPromise = null;
    throw err;
  }
}

export function preloadFFmpeg() {
  if (typeof window === "undefined") return;
  getFFmpeg().catch(() => {
    // Ignore background preload errors; will retry on submit
  });
}

export async function stitchVideosIntoOne(
  blobs: Blob[],
  mimeTypeHint?: string
): Promise<{ blob: Blob; mimeType: string }> {
  const ffmpeg = await getFFmpeg();
  const baseMime = (mimeTypeHint || blobs[0]?.type || "video/mp4")
    .toLowerCase()
    .split(";")[0]
    .trim();
  const ext = getExtensionFromMimeType(baseMime);
  const outMime = ext === "mp4" ? "video/mp4" : "video/webm";
  const outputName = `full_testimonial.${ext}`;

  const listLines: string[] = [];
  const writtenFiles: string[] = [];

  try {
    for (let i = 0; i < blobs.length; i++) {
      const fileName = `clip_${i + 1}.${ext}`;
      const buf = new Uint8Array(await blobs[i].arrayBuffer());
      await ffmpeg.writeFile(fileName, buf);
      writtenFiles.push(fileName);
      listLines.push(`file '${fileName}'`);
    }

    await ffmpeg.writeFile("concat_list.txt", listLines.join("\n"));
    writtenFiles.push("concat_list.txt");

    // Fast stream copy (no re-encoding — finishes in < 1 second)
    let exitCode = await ffmpeg.exec([
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      "concat_list.txt",
      "-c",
      "copy",
      outputName,
    ]);

    if (exitCode !== 0) {
      // Fallback: re-encode if clips had differing parameters
      exitCode = await ffmpeg.exec([
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        "concat_list.txt",
        "-preset",
        "ultrafast",
        outputName,
      ]);
    }

    if (exitCode !== 0) {
      throw new Error("Could not combine the 5 video clips.");
    }

    const data = await ffmpeg.readFile(outputName);
    writtenFiles.push(outputName);

    const uint8 =
      data instanceof Uint8Array
        ? new Uint8Array(data)
        : new TextEncoder().encode(String(data));
    const combinedBlob = new Blob([uint8.buffer], { type: outMime });
    if (combinedBlob.size === 0) {
      throw new Error("Combined video is empty.");
    }

    return { blob: combinedBlob, mimeType: outMime };
  } finally {
    for (const f of writtenFiles) {
      await ffmpeg.deleteFile(f).catch(() => {});
    }
  }
}
