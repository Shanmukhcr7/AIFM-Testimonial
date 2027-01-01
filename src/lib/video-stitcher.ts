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
  const inExt = getExtensionFromMimeType(baseMime);
  const outputName = "full_testimonial.mp4";

  const writtenFiles: string[] = [];
  const inputArgs: string[] = [];

  try {
    for (let i = 0; i < blobs.length; i++) {
      const clipMime = (blobs[i].type || baseMime).toLowerCase().split(";")[0].trim();
      const clipExt = getExtensionFromMimeType(clipMime) || inExt;
      const fileName = `clip_${i + 1}.${clipExt}`;
      const buf = new Uint8Array(await blobs[i].arrayBuffer());
      await ffmpeg.writeFile(fileName, buf);
      writtenFiles.push(fileName);
      inputArgs.push("-i", fileName);
    }

    const n = blobs.length;
    const scaleFilters = blobs
      .map(
        (_, i) =>
          `[${i}:v]scale=854:480:force_original_aspect_ratio=decrease,pad=854:480:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=24[v${i}]`
      )
      .join(";");

    const avStreams = blobs.map((_, i) => `[v${i}][${i}:a]`).join("");
    const filterComplexAV = `${scaleFilters};${avStreams}concat=n=${n}:v=1:a=1[v][a]`;

    let exitCode = await ffmpeg.exec([
      ...inputArgs,
      "-filter_complex",
      filterComplexAV,
      "-map",
      "[v]",
      "-map",
      "[a]",
      "-c:v",
      "libx264",
      "-preset",
      "ultrafast",
      "-crf",
      "26",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-ar",
      "44100",
      "-movflags",
      "+faststart",
      outputName,
    ]);

    // Fallback if any clip has no audio stream
    if (exitCode !== 0) {
      const vStreams = blobs.map((_, i) => `[v${i}]`).join("");
      const filterComplexV = `${scaleFilters};${vStreams}concat=n=${n}:v=1:a=0[v]`;
      exitCode = await ffmpeg.exec([
        ...inputArgs,
        "-filter_complex",
        filterComplexV,
        "-map",
        "[v]",
        "-c:v",
        "libx264",
        "-preset",
        "ultrafast",
        "-crf",
        "26",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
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
    const combinedBlob = new Blob([uint8.buffer], { type: "video/mp4" });
    if (combinedBlob.size === 0) {
      throw new Error("Combined video is empty.");
    }

    return { blob: combinedBlob, mimeType: "video/mp4" };
  } finally {
    for (const f of writtenFiles) {
      await ffmpeg.deleteFile(f).catch(() => {});
    }
  }
}
