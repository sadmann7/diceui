import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { rimraf } from "rimraf";

import { BASES } from "../registry/bases";
import { registries } from "../registry/registry";
import { STYLES } from "../registry/styles";

const STYLES_PATH = path.resolve(import.meta.dirname, "../public/r/styles");
const RESERVED_NAMES = new Set(["index", "registry"]);

async function cleanRegistry() {
  console.log("🧹 Starting registry cleanup...");

  try {
    const expectedStyleDirs = new Set<string>();
    for (const base of BASES) {
      for (const style of STYLES) {
        expectedStyleDirs.add(`${base.name}-${style.name}`);
      }
    }

    try {
      await fs.access(STYLES_PATH);
    } catch {
      console.log("📁 No styles directory found. Nothing to clean.");
      return;
    }

    const styleDirs = await fs.readdir(STYLES_PATH, { withFileTypes: true });
    const existingDirs = styleDirs
      .filter((d) => d.isDirectory())
      .map((d) => d.name);

    const orphanedDirs = existingDirs.filter(
      (dir) => !expectedStyleDirs.has(dir),
    );

    if (orphanedDirs.length > 0) {
      console.log(
        `\n🗑️  Removing ${orphanedDirs.length} orphaned style directories...`,
      );
      for (const dir of orphanedDirs) {
        const dirPath = path.join(STYLES_PATH, dir);
        await rimraf(dirPath);
        console.log(`  ✓ Removed directory: ${dir}/`);
      }
    }

    let totalOrphaned = 0;
    let totalValid = 0;

    for (const base of BASES) {
      const baseName = base.name;
      const registry = registries[baseName];

      const expectedItems = new Set<string>(RESERVED_NAMES);
      for (const item of registry.items) {
        expectedItems.add(item.name);
      }

      for (const style of STYLES) {
        const styleName = `${baseName}-${style.name}`;
        const styleDir = path.join(STYLES_PATH, styleName);

        try {
          await fs.access(styleDir);
        } catch {
          continue;
        }

        const files = await fs.readdir(styleDir);
        const jsonFiles = files.filter((f) => f.endsWith(".json"));

        for (const jsonFile of jsonFiles) {
          const itemName = path.basename(jsonFile, ".json");

          if (expectedItems.has(itemName)) {
            totalValid++;
          } else {
            const filePath = path.join(styleDir, jsonFile);
            await rimraf(filePath);
            console.log(`  ✓ Removed: ${styleName}/${jsonFile}`);
            totalOrphaned++;
          }
        }
      }
    }

    const indexPath = path.join(STYLES_PATH, "index.json");
    try {
      await fs.access(indexPath);
      totalValid++;
    } catch {}

    console.log(
      `\n🎉 Cleanup completed! Removed ${totalOrphaned + orphanedDirs.length} orphaned items.`,
    );

    console.log("\n📊 Summary:");
    console.log(`  - Expected style directories: ${expectedStyleDirs.size}`);
    console.log(`  - Orphaned directories removed: ${orphanedDirs.length}`);
    console.log(`  - Valid JSON files: ${totalValid}`);
    console.log(`  - Orphaned JSON files removed: ${totalOrphaned}`);
  } catch (error) {
    console.error("❌ Error during cleanup:", error);
    process.exit(1);
  }
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1])
) {
  cleanRegistry().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

export { cleanRegistry };
