import { writeFileSync } from "node:fs";
import { REGISTRY } from "../lib/registry.js";
writeFileSync(new URL("../registry.json", import.meta.url), JSON.stringify(REGISTRY, null, 2) + "\n");
console.log("registry.json synced, version", REGISTRY.version);
