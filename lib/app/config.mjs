/**
 * ctx2loc — Config
 *
 * Loads and resolves the default configuration from
 * data/defaults.json, merging with any CLI-provided overrides.
 */
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { dirname, resolve } from "node:path"

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

/**
 * Load the defaults JSON from the data directory.
 * Returns a plain object.
 */
export function loadDefaults() {
	const defaultsPath = resolve(__dirname, "../../data/defaults.json")
	const raw = readFileSync(defaultsPath, "utf-8")
	return JSON.parse(raw)
}
