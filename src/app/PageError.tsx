import { Button } from "@/components/Button";
import { PageGrid, Panel } from "@/components/Panel";
import { usePageHeader } from "./shell/pageHeader";

export function PageError() {
  usePageHeader("Something went wrong");
  return (
    <PageGrid>
      <Panel>
        <h2>This page didn’t load</h2>
        <p>Your data is safe. Try again, or choose another page from the menu.</p>
        <Button
          variant="primary"
          onClick={() => {
            window.location.reload();
          }}
        >
          Try again
        </Button>
      </Panel>
    </PageGrid>
  );
}
