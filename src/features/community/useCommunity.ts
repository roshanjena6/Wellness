import { useMemo } from "react";
import { useDataStore } from "@/data/stores/dataStore";
import { isSuspended, previewPosts, publicPosts, reportedItems, suspendedNames } from "@/domain/community";
import type { Id } from "@/domain/types";

/* The pages read only these, so nothing that leads to an employer reaches a component. */

export function useCommunity(profileId: Id) {
  const data = useDataStore((state) => state.data);
  return useMemo(
    () => ({
      suspended: isSuspended(data, profileId),
      posts: publicPosts(data, profileId),
      preview: previewPosts(data, profileId),
    }),
    [data, profileId],
  );
}

export function useModeration() {
  const data = useDataStore((state) => state.data);
  return useMemo(() => ({ items: reportedItems(data), suspended: suspendedNames(data) }), [data]);
}
