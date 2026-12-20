/* Where the pipeline reads and writes: raw downloads in data/raw/ (not in git), and the files
   the pages read in public/data/. */

import { fileURLToPath } from "node:url";

export const ROOT = fileURLToPath(new URL("../../", import.meta.url));
export const RAW_DIR = `${ROOT}data/raw/`;
export const DATA_DIR = `${ROOT}public/data/`;
