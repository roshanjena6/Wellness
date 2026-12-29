import { useEffect, useState } from "react";
import type { Recipe } from "@/domain/types";
import { loadRecipePhoto } from "./service";

/** An address for the coach's photo, or null while it loads, when there is none, or when it is missing. */
export function useRecipePhoto({ id, photoFileId }: Recipe): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!photoFileId) return;
    let address: string | null = null;
    let left = false;
    loadRecipePhoto(id)
      .then((photo) => {
        if (!photo || left) return;
        address = URL.createObjectURL(photo);
        setUrl(address);
      })
      .catch(() => undefined); // The drawn plate stays.
    return () => {
      left = true;
      if (address) URL.revokeObjectURL(address);
      setUrl(null);
    };
  }, [id, photoFileId]);
  return url;
}
