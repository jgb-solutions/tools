import { isCameraPage } from '../../security-headers'

/**
 * Links to the QR page load it in full instead of moving there inside the site, so the page
 * arrives with its own Permissions-Policy (camera=(self)) and Scan can use the camera right away.
 * The policy belongs to the page that was loaded first (security-headers.ts).
 */
export const needsFullLoad = (path: string) => isCameraPage(path)
