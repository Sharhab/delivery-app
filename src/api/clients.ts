export const API_URL = "https://api.awdelivery.cloud";

type RequestOptions = RequestInit & {
  json?: unknown;
};

async function request<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { json, headers, ...rest } = options;

  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${API_URL}${cleanPath}`;

  console.log("API REQUEST =>", url);

  let res: Response;

  try {
    res = await fetch(url, {
      ...rest,
      headers: {
        Accept: "application/json",
        ...(json !== undefined
          ? { "Content-Type": "application/json" }
          : {}),
        ...(headers || {}),
      },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
  } catch (error) {
    console.log("API NETWORK ERROR =>", url, error);

    throw new Error(
      "Network request failed. Check your internet connection and backend availability."
    );
  }

  const text = await res.text().catch(() => "");
  let data: unknown = null;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    console.log("API ERROR RESPONSE =>", url, res.status, data);

    const message =
      typeof data === "string"
        ? data
        : data &&
            typeof data === "object" &&
            "message" in data &&
            typeof (data as { message?: unknown }).message === "string"
          ? (data as { message: string }).message
          : `HTTP ${res.status}`;

    throw new Error(message);
  }

  console.log("API SUCCESS =>", url, data);

  return data as T;
}

export const api = {
  get: <T>(path: string, headers?: HeadersInit) =>
    request<T>(path, { headers }),

  post: <T>(path: string, json: unknown) =>
    request<T>(path, {
      method: "POST",
      json,
    }),

  put: <T>(path: string, json: unknown) =>
    request<T>(path, {
      method: "PUT",
      json,
    }),

  del: <T>(path: string) =>
    request<T>(path, {
      method: "DELETE",
    }),
};

export function toPublicImageUrl(url?: string) {
  if (!url) return "";

  let nextUrl = String(url).trim();

  if (!nextUrl) return "";

  // Replace old local backend URLs with the production Render backend.
  nextUrl = nextUrl.replace("http://localhost:4000", API_URL);
  nextUrl = nextUrl.replace("http://127.0.0.1:4000", API_URL);
  nextUrl = nextUrl.replace("http://10.237.190.83:4000", API_URL);
  nextUrl = nextUrl.replace("http://10.122.50.131:4000", API_URL);

  if (nextUrl.startsWith("http")) {
    return nextUrl;
  }

  const clean = nextUrl.startsWith("/") ? nextUrl : `/${nextUrl}`;

  return `${API_URL}${clean}`;
}