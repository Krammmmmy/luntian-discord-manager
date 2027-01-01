import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const configPath = path.resolve(here, '../config/server-structure.json');

export function loadStructure() {
  const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  if (!Array.isArray(parsed.categories)) throw new Error('config/server-structure.json must contain a categories array.');
  const seen = new Set();
  for (const category of parsed.categories) {
    if (!category.name || !Array.isArray(category.channels)) throw new Error('Every category needs a name and channels array.');
    const key = category.name.toLowerCase();
    if (seen.has(key)) throw new Error(`Duplicate category name: ${category.name}`);
    seen.add(key);
    for (const channel of category.channels) {
      if (!channel.name || !['text', 'voice', 'announcement'].includes(channel.type)) {
        throw new Error(`Invalid channel in ${category.name}: ${JSON.stringify(channel)}`);
      }
    }
  }
  return parsed;
}
