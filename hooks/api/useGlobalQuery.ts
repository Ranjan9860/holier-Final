"use client";

import { keepPreviousData, useQuery, type QueryKey, type UseQueryResult } from "@tanstack/react-query";
import { HTTP_METHOD } from "@/constants/http-method";
import { useGlobalFetch } from "@/hooks/api/useGlobalFetch";
import type { StorefrontError, TokenKind } from "@/lib/api/client";

export type QueryParams = {
  queryKey: QueryKey;
  url: string;
  enabled?: boolean;
  staleTime?: number;
  tokenKind?: TokenKind;
  /** Keep showing the previous page while the next one loads. */
  keepPrevious?: boolean;
};

export function useGlobalQuery<TData, TError = StorefrontError>(options: QueryParams): UseQueryResult<TData, TError> {
  const { callApi } = useGlobalFetch();
  return useQuery<TData, TError>({
    queryKey: options.queryKey,
    enabled: options.enabled ?? true,
    staleTime: options.staleTime,
    refetchOnWindowFocus: false,
    placeholderData: options.keepPrevious ? keepPreviousData : undefined,
    queryFn: () => callApi<TData>({ method: HTTP_METHOD.GET, url: options.url, tokenKind: options.tokenKind }),
    retry: false,
  });
}
