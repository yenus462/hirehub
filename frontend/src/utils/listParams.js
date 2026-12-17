// Turns the address-bar text into the parameters an API list call expects. Empty values are left out.
export function paramsFromQuery(queryString, keys, pageSize) {
  const params = new URLSearchParams(queryString);
  const api = { pageSize };
  for (const key of keys) {
    const value = params.get(key);
    if (value) api[key] = value;
  }
  return api;
}