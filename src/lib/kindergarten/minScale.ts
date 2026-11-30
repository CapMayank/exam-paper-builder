import { getKindergartenActivity } from "./registry";

/** Default smallest print scale for worksheet activities without an explicit floor. */
export const DEFAULT_MIN_SCALE = 0.65;

const MIN_SCALE_FLOOR = 0.4;
const MAX_SCALE_CEILING = 1;

function clampMinScale(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return DEFAULT_MIN_SCALE;
  return Math.min(MAX_SCALE_CEILING, Math.max(MIN_SCALE_FLOOR, value));
}

/**
 * Smallest print scale for an activity of `type` with `config` (worksheets only).
 * Uses `plugin.minScale?.(config)`, wraps in try/catch, falls back to DEFAULT_MIN_SCALE,
 * and clamps to [0.4, 1].
 */
export function activityMinScale(type: string, config: unknown): number {
  const plugin = getKindergartenActivity(type);
  if (!plugin?.minScale) return DEFAULT_MIN_SCALE;
  try {
    return clampMinScale(plugin.minScale(config));
  } catch {
    return DEFAULT_MIN_SCALE;
  }
}
