import type { NextApiRequest, NextApiResponse } from "next";

/**
 * What the three API routes share.
 *
 * The commercetools credentials travel in the POST body, never in the URL:
 * URLs end up in request logs and caches, and a client secret must not.
 * Responses are built from those credentials, so they are never cached.
 *
 * SERVER ONLY.
 */

export interface Credentials {
  projectKey: string;
  clientId: string;
  clientSecret: string;
  region: string;
}

const text = (value: unknown): string => (typeof value === "string" || typeof value === "number" ? `${value}`.trim() : "");

/**
 * The JSON body of a POST, or null once the request has been answered.
 * Anything but POST is refused, so credentials cannot be sent in a query string.
 */
export function readBody(request: NextApiRequest, response: NextApiResponse): Record<string, unknown> | null {
  response.setHeader("Cache-Control", "private, no-store");

  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    response.status(405).json({ error: "Use POST with a JSON body." });
    return null;
  }

  const body = request.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    response.status(400).json({ error: "Request body must be JSON." });
    return null;
  }

  return body as Record<string, unknown>;
}

/** The credentials from the body, or null once a 400 has been sent. */
export function readCredentials(body: Record<string, unknown>, response: NextApiResponse): Credentials | null {
  const credentials = {
    projectKey: text(body.projectKey),
    clientId: text(body.clientId),
    clientSecret: text(body.clientSecret),
    region: text(body.region),
  };

  if (!credentials.projectKey || !credentials.clientId || !credentials.clientSecret || !credentials.region) {
    response.status(400).json({
      error: "Missing required parameters: projectKey, clientId, clientSecret, region",
    });
    return null;
  }

  return credentials;
}

export { text as bodyText };
