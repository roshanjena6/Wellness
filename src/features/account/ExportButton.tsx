import { Button } from "@/components/Button";
import { downloadFile } from "@/components/downloadFile";
import { showError } from "@/components/messages/store";
import { exportMyData } from "./service";

export const ExportButton = () => (
  <Button
    onClick={() => {
      const result = exportMyData();
      if (result.ok) downloadFile(result.fileName, result.content);
      else showError(result);
    }}
  >
    Export my data
  </Button>
);
