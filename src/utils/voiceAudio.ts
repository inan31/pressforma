import OpusMediaRecorder from "opus-media-recorder";
import encoderWorkerUrl from "opus-media-recorder/encoderWorker.umd.js?url";
import oggOpusWasmUrl from "opus-media-recorder/OggOpusEncoder.wasm?url";
import webmOpusWasmUrl from "opus-media-recorder/WebMOpusEncoder.wasm?url";

const OGG_OPUS_MIME = "audio/ogg;codecs=opus";

const audioContextCtor = () => {
  if (typeof window === "undefined") return null;
  return window.AudioContext || (window as any).webkitAudioContext || null;
};

const shouldConvertToOpus = (mimeType?: string | null, filename?: string | null) => {
  const mime = (mimeType || "").toLowerCase();
  const name = (filename || "").toLowerCase();
  if (mime.includes("audio/webm")) return true;
  if (mime.includes("audio/ogg") && mime.includes("opus")) return false;
  if (name.endsWith(".webm")) return true;
  if (name.endsWith(".ogg") || name.endsWith(".opus")) return false;
  return false;
};

const toOggFilename = (filename?: string | null) => {
  const raw = (filename || "voice").split("?")[0];
  const name = raw.replace(/\.[^.]+$/, "").trim() || "voice";
  return `${name}.ogg`;
};

const createRecorderInstance = (stream: MediaStream, mimeType = OGG_OPUS_MIME) => {
  const NativeRecorder = typeof window !== "undefined" ? window.MediaRecorder : undefined;
  const supportsNativeOgg = !!NativeRecorder?.isTypeSupported?.(mimeType);

  if (supportsNativeOgg && NativeRecorder) {
    return new NativeRecorder(stream, { mimeType });
  }

  const RecorderCtor: any = OpusMediaRecorder;
  return new RecorderCtor(
    stream,
    { mimeType },
    {
      encoderWorkerFactory: () => new Worker(encoderWorkerUrl),
      OggOpusEncoderWasmPath: oggOpusWasmUrl,
      WebMOpusEncoderWasmPath: webmOpusWasmUrl,
    }
  );
};

export const createVoiceRecorder = async (stream: MediaStream) => {
  const recorder = createRecorderInstance(stream, OGG_OPUS_MIME);
  return {
    recorder,
    mimeType: recorder.mimeType || OGG_OPUS_MIME,
  };
};

export const ensureOpusVoiceFile = async (input: Blob | File, filename?: string | null): Promise<File> => {
  const sourceName = filename || (input instanceof File ? input.name : "voice.webm");

  if (!shouldConvertToOpus(input.type, sourceName)) {
    return input instanceof File
      ? input
      : new File([input], sourceName, { type: input.type || "application/octet-stream" });
  }

  const AudioContextClass = audioContextCtor();
  if (!AudioContextClass) {
    return input instanceof File
      ? input
      : new File([input], sourceName, { type: input.type || "application/octet-stream" });
  }

  let decodeContext: AudioContext | null = null;
  let playbackContext: AudioContext | null = null;
  let destination: MediaStreamAudioDestinationNode | null = null;

  try {
    decodeContext = new AudioContextClass();
    const arrayBuffer = await input.arrayBuffer();
    const decoded = await decodeContext.decodeAudioData(arrayBuffer.slice(0));
    await decodeContext.close();
    decodeContext = null;

    playbackContext = new AudioContextClass();
    destination = playbackContext.createMediaStreamDestination();
    const source = playbackContext.createBufferSource();
    source.buffer = decoded;
    source.connect(destination);

    const recorder = createRecorderInstance(destination.stream, OGG_OPUS_MIME);
    const chunks: BlobPart[] = [];

    const blobPromise = new Promise<Blob>((resolve, reject) => {
      recorder.addEventListener("dataavailable", (event: any) => {
        if (event.data?.size) chunks.push(event.data);
      });
      recorder.addEventListener("stop", () => {
        resolve(new Blob(chunks, { type: OGG_OPUS_MIME }));
      });
      recorder.addEventListener("error", (event: any) => {
        reject(event?.error || new Error("voice transcode failed"));
      });
    });

    await playbackContext.resume();
    recorder.start();
    source.start(0);

    await new Promise<void>((resolve) => {
      source.addEventListener(
        "ended",
        () => {
          try {
            if (recorder.state !== "inactive") recorder.stop();
          } finally {
            resolve();
          }
        },
        { once: true }
      );
    });

    const transcodedBlob = await blobPromise;
    return new File([transcodedBlob], toOggFilename(sourceName), { type: OGG_OPUS_MIME });
  } catch {
    return input instanceof File
      ? input
      : new File([input], sourceName, { type: input.type || "application/octet-stream" });
  } finally {
    destination?.stream.getTracks().forEach((track) => track.stop());
    if (decodeContext && decodeContext.state !== "closed") {
      await decodeContext.close().catch(() => undefined);
    }
    if (playbackContext && playbackContext.state !== "closed") {
      await playbackContext.close().catch(() => undefined);
    }
  }
};

export const ensureOpusVoiceFileFromUrl = async (url: string, filename?: string | null) => {
  const response = await fetch(url, { mode: "cors" });
  if (!response.ok) throw new Error("voice fetch failed");
  const blob = await response.blob();
  return ensureOpusVoiceFile(blob, filename);
};

export const getVoiceShareFilename = (filename?: string | null) => toOggFilename(filename);
