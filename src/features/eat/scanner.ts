import { normaliseBarcode } from "@/domain/barcode";

/** Built into some browsers, and not in TypeScript's list yet. */
interface NativeDetector {
  detect(image: HTMLCanvasElement): Promise<{ rawValue: string }[]>;
}
interface NativeDetectorClass {
  new (options: { formats: string[] }): NativeDetector;
  getSupportedFormats(): Promise<string[]>;
}
type Reader = (canvas: HTMLCanvasElement) => string | null | Promise<string | null>;

const formats = ["ean_13", "ean_8", "upc_a"];

async function nativeReader(): Promise<Reader | null> {
  const Detector = (globalThis as { BarcodeDetector?: NativeDetectorClass }).BarcodeDetector;
  if (!Detector) return null;
  try {
    const supported = await Detector.getSupportedFormats();
    if (!formats.every((format) => supported.includes(format))) return null;
    const detector = new Detector({ formats });
    return async (canvas) => (await detector.detect(canvas))[0]?.rawValue ?? null;
  } catch {
    return null;
  }
}

/** A large library, so it loads only when someone scans. */
async function libraryReader(): Promise<Reader> {
  const {
    BarcodeFormat,
    BinaryBitmap,
    DecodeHintType,
    HTMLCanvasElementLuminanceSource,
    HybridBinarizer,
    MultiFormatReader,
  } = await import("@zxing/library");
  const reader = new MultiFormatReader();
  reader.setHints(
    new Map<number, unknown>([
      [DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.UPC_A, BarcodeFormat.EAN_8]],
      [DecodeHintType.TRY_HARDER, true],
    ]),
  );
  return (canvas) => {
    try {
      const source = new HTMLCanvasElementLuminanceSource(canvas);
      return reader.decodeWithState(new BinaryBitmap(new HybridBinarizer(source))).getText();
    } catch {
      return null; // It throws when there is no barcode in the picture.
    }
  };
}

let loading: Promise<Reader> | null = null;
/** Fails only when the scanner itself can't load. The next call tries again. */
function loadReader(): Promise<Reader> {
  loading ??= nativeReader()
    .then((native) => native ?? libraryReader())
    .catch((error: unknown) => {
      loading = null;
      throw error;
    });
  return loading;
}

/** Reads one picture. Gives a valid 13-digit code, or null. */
async function readCanvas(canvas: HTMLCanvasElement): Promise<string | null> {
  const read = await loadReader();
  const text = await Promise.resolve(read(canvas)).catch(() => null);
  return text === null ? null : normaliseBarcode(text);
}

const LONGEST_SIDE = 1400;

function draw(canvas: HTMLCanvasElement, image: CanvasImageSource, width: number, height: number): void {
  const scale = Math.min(1, LONGEST_SIDE / Math.max(width, height));
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext("2d", { willReadFrequently: true })?.drawImage(image, 0, 0, canvas.width, canvas.height);
}

export async function readPhoto(file: Blob): Promise<string | null> {
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  draw(canvas, image, image.width, image.height);
  image.close();
  return readCanvas(canvas);
}

const READ_EVERY = 220;

/** Reads the live picture until it finds a code or is stopped. */
export function readVideo(video: HTMLVideoElement, onCode: (code: string) => void, onFailed: () => void): () => void {
  const canvas = document.createElement("canvas");
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  const look = async () => {
    let code: string | null = null;
    if (video.videoWidth) {
      draw(canvas, video, video.videoWidth, video.videoHeight);
      code = await readCanvas(canvas);
    }
    if (stopped) return;
    if (code) onCode(code);
    else timer = setTimeout(run, READ_EVERY);
  };
  const run = () => {
    look().catch(() => {
      if (!stopped) onFailed();
    });
  };
  run();
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}
