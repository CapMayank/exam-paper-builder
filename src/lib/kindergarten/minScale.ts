import { WORKSHEET_FIT_LEVELS } from "../printFit";

/**
 * The smallest size a worksheet prints at: the last step print shrinks to. Every activity on a worksheet
 * shares this floor, so they all shrink together and print at one even size.
 */
export const WORKSHEET_MIN_SCALE = WORKSHEET_FIT_LEVELS[WORKSHEET_FIT_LEVELS.length - 1].zoom;

/** Kept for callers that predate the shared floor. */
export const DEFAULT_MIN_SCALE = WORKSHEET_MIN_SCALE;

/**
 * Smallest print scale for an activity on a worksheet. The same for every activity (see WORKSHEET_MIN_SCALE);
 * the arguments stay so callers can pass what they have.
 */
export function activityMinScale(_type: string, _config: unknown): number {
  void _type;
  void _config;
  return WORKSHEET_MIN_SCALE;
}
