import { writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  target: "node16",
  dts: true,
  sourcemap: true,
  clean: true,
  external: ["react", "react-dom", "framer-motion"],
  async onSuccess() {
    // Node import and require share one runtime and one back context.
    const require = createRequire(import.meta.url);
    const entry = resolve("dist/index.cjs");
    delete require.cache[entry];
    const names = Object.keys(require(entry));
    await writeFile("dist/index.node.js", `export { ${names.join(", ")} } from "./index.cjs";\n`);
  },
});
