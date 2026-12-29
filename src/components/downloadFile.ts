/** Saves text or a file on the person's device. */
export function downloadFile(fileName: string, content: string | Blob, type = "application/json"): void {
  const url = URL.createObjectURL(typeof content === "string" ? new Blob([content], { type }) : content);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  // Some browsers read the address just after the click.
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
