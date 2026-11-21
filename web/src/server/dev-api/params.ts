export async function parseApiParams(request: Request): Promise<Record<string, string>> {
  const url = new URL(request.url);
  const params: Record<string, string> = {};
  url.searchParams.forEach((value, key) => {
    params[key] = value;
  });

  if (request.method === "POST") {
    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      try {
        const body = (await request.json()) as Record<string, unknown>;
        for (const [k, v] of Object.entries(body)) {
          if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") params[k] = String(v);
        }
      } catch {
        // ignore
      }
    } else {
      try {
        const form = await request.formData();
        form.forEach((value, key) => {
          if (typeof value === "string") params[key] = value;
        });
      } catch {
        // ignore
      }
    }
  }

  return params;
}
