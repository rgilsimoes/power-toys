import * as Schema from "effect/Schema";
import { useLocalStorage } from "../../hooks/useLocalStorage";

export const HIDE_EMPTY_PROJECTS_KEY = "power-toys:hide-empty-projects";

export function useHideEmptyProjects() {
  return useLocalStorage(HIDE_EMPTY_PROJECTS_KEY, false, Schema.Boolean);
}
