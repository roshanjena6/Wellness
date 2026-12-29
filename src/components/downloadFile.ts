/** Saves text as a file on the person's device. */
export function downloadFile(fileName: string, content: string, type = "application/json"): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  // Some browsers read the address just after the click.
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
