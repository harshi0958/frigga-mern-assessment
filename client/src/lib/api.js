const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000/api/v1";
const tokenKey = "frigga.auth.token";

export async function apiRequest(path, { body, headers = {}, ...options } = {}) {
  const token = localStorage.getItem(tokenKey);
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

  if (response.status === 204) return null;

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error?.message ?? "The request could not be completed");
  }
  return payload;
}

export { tokenKey };
