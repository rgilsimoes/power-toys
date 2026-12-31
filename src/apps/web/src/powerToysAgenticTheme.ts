import { parseThemeFile } from "@t3tools/shared/themeFile";
import themeJson from "../public/themes/power-toys-agentic.json?raw";

export const POWER_TOYS_AGENTIC_THEME = parseThemeFile(JSON.parse(themeJson));
