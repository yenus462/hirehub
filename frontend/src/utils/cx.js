// Joins class names and skips empty ones: cx("a", false, "b") gives "a b"
export function cx(...parts) {
  return parts.filter(Boolean).join(" ");
}