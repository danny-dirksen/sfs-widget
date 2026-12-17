import path from "path";

/** Path to the directory where persistent data is stored, including logs and cached data. */
export const PERSISTANCE_DIRECTORY = path.join(process.cwd(), "var");
