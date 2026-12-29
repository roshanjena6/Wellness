import { Outlet } from "react-router";
import type { PageInfo, TabInfo } from "@/app/navigation";
import { LinkTabs } from "@/components/Tabs";
import styles from "./TabbedPlaceholder.module.css";

/** Keeps the tabs in place while the page under them changes. */
export function TabbedPlaceholder({ page, tabs }: { page: PageInfo; tabs: readonly TabInfo[] }) {
  return (
    <div className={styles.stack}>
      <LinkTabs label={page.label} tabs={tabs.map((tab) => ({ to: tab.path, label: tab.label }))} />
      <Outlet />
    </div>
  );
}
