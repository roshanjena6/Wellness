import { Outlet } from "react-router";
import { LinkTabs } from "@/components/Tabs";
import type { PageInfo, TabInfo } from "./navigation";
import styles from "./TabbedPages.module.css";

/** Keeps the tabs in place while the page under them changes. */
export function TabbedPages({ page, tabs }: { page: PageInfo; tabs: readonly TabInfo[] }) {
  return (
    <div className={styles.stack}>
      <LinkTabs label={page.label} tabs={tabs.map((tab) => ({ to: tab.path, label: tab.label }))} />
      <Outlet />
    </div>
  );
}
