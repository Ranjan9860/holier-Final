"use client";

import { useMutation, type UseMutationResult } from "@tanstack/react-query";
import type { HTTP_METHOD } from "@/constants/http-method";
import { useGlobalFetch } from "@/hooks/api/useGlobalFetch";
import type { StorefrontError, TokenKind } from "@/lib/api/client";

export type MutationParams<TVariables = unknown> = {
  method: HTTP_METHOD;
  /** Static url, or built from the variables (e.g. an id). */
  url: string | ((variables: TVariables) => string);
  /** Body to send; defaults to the variables themselves. */
  getBody?: (variables: TVariables) => unknown;
  tokenKind?: TokenKind;
};

export function useGlobalMutation<TData, TError = StorefrontError, TVariables = unknown>(
  options: MutationParams<TVariables>,
): UseMutationResult<TData, TError, TVariables> {
  const { callApi } = useGlobalFetch();
  return useMutation<TData, TError, TVariables>({
    mutationFn: (variables) =>
      callApi<TData>({
        method: options.method,
        url: typeof options.url === "function" ? options.url(variables) : options.url,
        body: options.getBody ? options.getBody(variables) : variables,
        tokenKind: options.tokenKind,
      }),
  });
}
