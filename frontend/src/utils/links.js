// A notification link is used only when it is a path inside our own site, such as
// "/seeker/applications/12". Web addresses ("https://...") and tricks such as "//evil.com"
// are refused, so a link can never send someone to another site.
export function safeInternalPath(link) {
  return typeof link === "string" && /^\/(?!\/)[^\s\\]*$/.test(link) ? link : null;
}