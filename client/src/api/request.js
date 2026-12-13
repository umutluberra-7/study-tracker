// Every request goes to a RELATIVE URL (/api/...): no host, no port.
export async function request(path, { method = 'GET', body } = {}) {
  const options = { method, headers: {} };
  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`/api${path}`, options);

  if (response.status === 204) {
    return null;
  }

  // Parse JSON if there is any (a 502 from nginx, for example, is HTML).
  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const message = data?.error?.message ?? `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.details = data?.error?.details;
    throw error;
  }

  return data;
}
