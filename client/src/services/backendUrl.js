// Single-origin deployment: the API server also serves the built client.
// API + socket.io + uploads are same-origin, so relative URLs always work
// (locally AND through the preview tunnel). VITE_API_URL still overrides.
export function backendOrigin() {
  return '';
}

export function resolveApiBase() {
  return import.meta.env.VITE_API_URL || '/api';
}

export function resolveAsset(path) {
  return path;
}
