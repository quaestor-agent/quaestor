/** Reads JSON from the site's own API. When the site is too busy to answer, it asks again twice. */
export async function get<T>(url: string, signal?: AbortSignal): Promise<T> {
  for (let tries = 0; ; tries++) {
    const response = await fetch(url, { signal }).catch((error) => {
      if (signal?.aborted || tries >= 2) throw error;
      return null;
    });
    if (response?.ok) return response.json() as Promise<T>;
    if (response && (response.status < 500 || tries >= 2)) throw new Error(String(response.status));
    await new Promise((resolve) => setTimeout(resolve, 800 * (tries + 1)));
    signal?.throwIfAborted();
  }
}
