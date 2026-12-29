import { useLayoutEffect } from "react";
import { create } from "zustand";

interface PageHeader {
  title: string;
  subtitle: string;
}
export const usePageHeaderStore = create<PageHeader>(() => ({ title: "", subtitle: "" }));

/** Every page calls this. The title and subtitle show in the sky. */
export function usePageHeader(title: string, subtitle = ""): void {
  useLayoutEffect(() => {
    usePageHeaderStore.setState({ title, subtitle });
    document.title = title === "WorkWell" ? title : `${title} | WorkWell`;
  }, [title, subtitle]);
}
