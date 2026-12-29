import { useEffect } from "react";
import { showError } from "@/components/messages/store";
import { useDataStore } from "@/data/stores/dataStore";

/** Tells the person when their changes can't be saved, or their saved data couldn't be used. */
export function useStorageMessages(): void {
  const failedSaves = useDataStore((state) => state.failedSaves);
  const recovered = useDataStore((state) => state.recovered);
  useEffect(() => {
    if (failedSaves)
      showError({
        title: "Changes can’t be saved",
        message:
          "This browser’s storage is full, so new changes may be lost when you close the page. Remove a logo or reset the demo.",
        stays: true,
      });
  }, [failedSaves]);
  useEffect(() => {
    if (recovered)
      showError({
        title: "Saved data couldn’t be read",
        message: "WorkWell has started again from the sample data. A copy of the old data is kept in this browser.",
        stays: true,
      });
  }, [recovered]);
}
