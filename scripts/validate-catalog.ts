import { curatedCatalog } from "../src/server/curated-catalog";
console.log(
  `Valid curated catalog: ${curatedCatalog.length} products. ${curatedCatalog.length === 0 ? "Fictional SG/MY demo mode; marketplace links are not connected." : "Verify listing evidence and link ownership before publishing."}`,
);
