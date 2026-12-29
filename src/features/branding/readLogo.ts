import { refuse, type Result } from "@/domain/result";
import type { CompanyLogo } from "@/domain/types";
import samples from "./sample-logos.json";

const TITLE = "Logo not added";
const MOST_BYTES = 300_000;
/** Bigger pictures than this are made smaller, because the logo is saved with the company. */
const MOST_CHARACTERS = 60_000;
const LONGEST_SIDE = 360;
const SVG = "image/svg+xml";
export const logoTypes = `image/png,image/jpeg,image/webp,${SVG}`;

const readAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(typeof reader.result === "string" ? reader.result : "");
    };
    reader.onerror = () => {
      reject(new Error("The file couldn’t be read"));
    };
    reader.readAsDataURL(file);
  });

async function toLogo(dataUrl: string): Promise<CompanyLogo> {
  const image = new Image();
  image.src = dataUrl;
  await image.decode();
  const width = image.naturalWidth || 1;
  const height = image.naturalHeight || 1;
  const aspectRatio = width / height;
  if (dataUrl.length <= MOST_CHARACTERS || dataUrl.startsWith(`data:${SVG}`)) return { dataUrl, aspectRatio };
  const scale = Math.min(1, LONGEST_SIDE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  return { dataUrl: canvas.toDataURL("image/webp", 0.86), aspectRatio };
}

export async function readLogo(file: File): Promise<Result<{ logo: CompanyLogo }>> {
  if (!logoTypes.split(",").includes(file.type)) return refuse("Choose a PNG, JPG, WebP or SVG file", TITLE, "logo");
  if (file.size > MOST_BYTES) return refuse("That file is over 300 KB. Choose a smaller one.", TITLE, "logo");
  try {
    return { ok: true, logo: await toLogo(await readAsDataUrl(file)) };
  } catch {
    return refuse("That image couldn’t be read. Try another file.", TITLE, "logo");
  }
}

export function sampleLogo(shape: keyof typeof samples): CompanyLogo {
  const { svg, width, height } = samples[shape];
  return { dataUrl: `data:${SVG};utf8,${encodeURIComponent(svg)}`, aspectRatio: width / height };
}
