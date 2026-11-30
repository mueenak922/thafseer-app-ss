/** Fetch a JSON API endpoint and fail with a readable message instead of a JSON parse crash. */
export async function postJson<T = any>(url: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Network error — you appear to be offline. Reconnect to generate AI content.');
  }

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok || !data) {
    throw new Error(
      data?.message ||
        (res.status === 404
          ? 'The translation service is not available on this server. Run the app with `npm run dev` so the AI engine is reachable.'
          : `The translation service returned an invalid response (HTTP ${res.status}).`)
    );
  }

  if (data.status && data.status !== 'ok') {
    throw new Error(data.message || 'The translation service reported an error.');
  }

  return data as T;
}

export async function getJson<T = any>(url: string): Promise<T> {
  const res = await fetch(url);
  const text = await res.text();
  try {
    return (text ? JSON.parse(text) : null) as T;
  } catch {
    throw new Error('The server returned an invalid response.');
  }
}
