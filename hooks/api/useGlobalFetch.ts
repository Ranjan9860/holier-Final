"use client";

import { HTTP_METHOD } from "@/constants/http-method";
import { storefrontRequest, type TokenKind } from "@/lib/api/client";

export type GlobalFetchProps = {
  url: string;
  method?: HTTP_METHOD;
  /** Plain objects are JSON-encoded; FormData is sent as-is. */
  body?: unknown;
  /** Attach the guest cart/wishlist token (and store a refreshed one). */
  tokenKind?: TokenKind;
};

/**
 * Single entry for browser API calls. Wraps `storefrontRequest` so CSRF, guest
 * tokens, the `/api` proxy and (via the proxy) demo mode behave exactly as before.
 * Throws `StorefrontError` on a non-2xx response.
 */
export const useGlobalFetch = () => {
  const callApi = <T = unknown>({ url, method = HTTP_METHOD.GET, body, tokenKind }: GlobalFetchProps) =>
    storefrontRequest<T>(
      url,
      {
        method,
        body: body === undefined || method === HTTP_METHOD.GET ? undefined : body instanceof FormData ? body : JSON.stringify(body),
      },
      tokenKind,
    );

  return { callApi };
};
