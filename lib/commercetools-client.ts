import {
  ClientBuilder,
  type AuthMiddlewareOptions,
  type HttpMiddlewareOptions,
} from '@commercetools/ts-client';
import { createApiBuilderFromCtpClient } from '@commercetools/platform-sdk';

/**
 * The commercetools regions, as they appear in the API host names
 * (https://docs.commercetools.com/api/general-concepts#hosts).
 * The region becomes part of the host the credentials are sent to, so only
 * these values are accepted.
 */
export const COMMERCETOOLS_REGIONS = [
  'us-central1.gcp',
  'us-east-2.aws',
  'europe-west1.gcp',
  'eu-central-1.aws',
  'australia-southeast1.gcp',
] as const;

export type CommercetoolsRegion = (typeof COMMERCETOOLS_REGIONS)[number];

/** Spellings people enter that mean one of the regions above. */
const REGION_ALIASES: Record<string, CommercetoolsRegion> = {
  'australia-southeast1': 'australia-southeast1.gcp',
};

export class InvalidRegionError extends Error {
  statusCode = 400;

  constructor(region: string) {
    super(`Unknown region "${region.slice(0, 60)}". Use one of: ${COMMERCETOOLS_REGIONS.join(', ')}`);
    this.name = 'InvalidRegionError';
    Object.setPrototypeOf(this, InvalidRegionError.prototype);
  }
}

/** The region as commercetools spells it, or an InvalidRegionError. */
export function resolveRegion(value: string): CommercetoolsRegion {
  const region = `${value ?? ''}`.trim().toLowerCase();
  const known = COMMERCETOOLS_REGIONS.find((r) => r === region) ?? REGION_ALIASES[region];
  if (!known) throw new InvalidRegionError(region);
  return known;
}

interface BuildClientOptions {
  projectKey: string;
  clientId: string;
  clientSecret: string;
  region: string;
  scopes?: string[];
}

export function createCommercetoolsClient({
  projectKey,
  clientId,
  clientSecret,
  region: requestedRegion,
  scopes = [`view_products:${projectKey}`],
}: BuildClientOptions) {
  const region = resolveRegion(requestedRegion);

  const authMiddlewareOptions: AuthMiddlewareOptions = {
    host: `https://auth.${region}.commercetools.com`,
    projectKey,
    credentials: {
      clientId,
      clientSecret,
    },
    scopes,
    httpClient: fetch,
  };

  const httpMiddlewareOptions: HttpMiddlewareOptions = {
    host: `https://api.${region}.commercetools.com`,
    httpClient: fetch,
  };

  const ctpClient = new ClientBuilder()
    .withProjectKey(projectKey)
    .withClientCredentialsFlow(authMiddlewareOptions)
    .withHttpMiddleware(httpMiddlewareOptions)
    .build();

  return createApiBuilderFromCtpClient(ctpClient).withProjectKey({ projectKey });
}
