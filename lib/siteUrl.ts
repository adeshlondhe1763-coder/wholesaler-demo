export function getSiteUrl(): URL {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configuredUrl) {
    let url: URL;
    try {
      url = new URL(configuredUrl);
    } catch {
      throw new Error("NEXT_PUBLIC_SITE_URL must be an absolute URL.");
    }

    if (url.protocol !== "https:" && url.protocol !== "http:") {
      throw new Error("NEXT_PUBLIC_SITE_URL must use HTTP or HTTPS.");
    }

    return new URL(url.origin);
  }

  const vercelHost = process.env.VERCEL_URL?.trim();
  if (vercelHost) {
    return new URL(
      vercelHost.startsWith("http") ? vercelHost : `https://${vercelHost}`,
    );
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Set NEXT_PUBLIC_SITE_URL to the production website URL before building.",
    );
  }

  return new URL("http://localhost:3000");
}
