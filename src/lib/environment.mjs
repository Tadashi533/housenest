export function resolveHttpUrl(value, fallback, label) {
  let url;
  try {
    url = new URL(value?.trim() || fallback);
  } catch {
    throw new Error(`${label} must be an absolute HTTP or HTTPS URL.`);
  }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error(`${label} must use HTTP or HTTPS without credentials, a query, or a fragment.`);
  }
  return url.href.replace(/\/+$/, "");
}

export function getBackendUrl() {
  return resolveHttpUrl(process.env.CODEIGNITER_URL, "http://127.0.0.1:8080", "CODEIGNITER_URL");
}

export function getSiteUrl() {
  const value = resolveHttpUrl(process.env.NEXT_PUBLIC_SITE_URL, "http://localhost:3000", "NEXT_PUBLIC_SITE_URL");
  if (new URL(value).pathname !== "/") {
    throw new Error("NEXT_PUBLIC_SITE_URL must contain only the website origin.");
  }
  return value;
}
