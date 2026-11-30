import { getClipartById } from "./clipartLibrary";

const UPLOAD_PREFIX = "/api/uploads/";

/** A picture field holds either a clipart id or the URL of an uploaded picture. */
export function isUploadRef(v?: string): boolean {
  return !!v && v.startsWith(UPLOAD_PREFIX);
}

/** The clipart's name; "" for an upload (its file name is not a word) or an unknown id. */
export function pictureName(v?: string): string {
  if (!v || isUploadRef(v)) return "";
  return getClipartById(v)?.name ?? "";
}
