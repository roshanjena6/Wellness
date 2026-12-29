import { useEffect, useState } from "react";
import type { Id } from "@/domain/types";
import { loadDocumentImage } from "./service";

type Image = { state: "loading" } | { state: "ready"; url: string } | { state: "failed"; message: string };

/** Reads an uploaded picture from this browser. */
export function useDocumentImage(id: Id, fileId: Id): Image {
  const [image, setImage] = useState<Image>({ state: "loading" });
  useEffect(() => {
    let url: string | null = null;
    let left = false;
    void loadDocumentImage(id).then((result) => {
      if (left) return;
      if (!result.ok) {
        setImage({ state: "failed", message: result.message });
        return;
      }
      url = URL.createObjectURL(result.content);
      setImage({ state: "ready", url });
    });
    return () => {
      left = true;
      if (url) URL.revokeObjectURL(url);
      setImage({ state: "loading" });
    };
  }, [id, fileId]);
  return image;
}
