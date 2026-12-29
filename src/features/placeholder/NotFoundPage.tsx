import { usePageHeader } from "@/app/shell/pageHeader";
import { ButtonLink } from "@/components/Button";
import { PageGrid, Panel } from "@/components/Panel";

export function NotFoundPage() {
  usePageHeader("Page not found");
  return (
    <PageGrid>
      <Panel>
        <p>There’s nothing at this address. It may have moved, or the link may be wrong.</p>
        <ButtonLink to="/" variant="primary">
          Go to your first page
        </ButtonLink>
      </Panel>
    </PageGrid>
  );
}
