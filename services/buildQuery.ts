export const buildQuery = (
  base: string,
  params?: Record<string, string | number | boolean | string[] | undefined | null>,
) => {
  if (!params) return base;
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    if (Array.isArray(value)) {
      if (value.length > 0) query.append(key, value.join(","));
    } else {
      query.append(key, String(value));
    }
  });
  const queryString = query.toString();
  return queryString ? `${base}?${queryString}` : base;
};
