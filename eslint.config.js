import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

const storage = ["localStorage", "sessionStorage", "indexedDB"].map((name) => ({
  name,
  message: "Go through a hook, then a service, then src/data.",
}));

export default tseslint.config(
  { ignores: [".claude", "dist", "dist-e2e", "dist-pages", "reference", "node_modules", "test-results", "playwright-report"] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: { globals: globals.browser },
    rules: {
      "no-alert": "error",
      "no-restricted-globals": ["error", "alert", "confirm", "prompt", ...storage],
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: "Render elements instead of HTML strings.",
        },
      ],
      "@typescript-eslint/no-explicit-any": "error",
    },
  },
  { files: ["src/**/*.{ts,tsx}"], ...reactHooks.configs.flat.recommended },
  { files: ["scripts/*.mjs"], languageOptions: { globals: globals.node } },
  { files: ["src/data/**/*.ts", "src/**/*.test.ts", "tests/e2e/**/*.ts"], rules: { "no-restricted-globals": "off" } },
);
