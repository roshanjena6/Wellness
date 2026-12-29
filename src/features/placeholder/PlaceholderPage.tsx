import { usePageHeader } from "@/app/shell/pageHeader";
import type { PageInfo } from "@/app/navigation";
import { PageGrid, Panel } from "@/components/Panel";

/** Stands in for a page until its build phase. */
export function PlaceholderPage({ page }: { page: PageInfo }) {
  usePageHeader(page.title, page.subtitle);
  return (
    <PageGrid>
      <Panel>
        <h2>{page.label}</h2>
        <p>This page is built in phase {page.phase}.</p>
      </Panel>
    </PageGrid>
  );
}
