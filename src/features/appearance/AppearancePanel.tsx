import { Panel } from "@/components/Panel";
import { SegmentedButtons, type Segment } from "@/components/Tabs";
import type { Theme } from "@/data/uiPreferences";
import { changeTheme, useTheme } from "./themeStore";

const themes: readonly Segment<Theme>[] = [
  { value: "device", label: "Match device" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

export function AppearancePanel() {
  return (
    <Panel>
      <h2>Appearance</h2>
      <p>Choose how WorkWell looks in this browser.</p>
      <SegmentedButtons label="Theme" look="tabs" options={themes} value={useTheme()} onChange={changeTheme} />
    </Panel>
  );
}
