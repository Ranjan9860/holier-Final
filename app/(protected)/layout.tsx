import type { Metadata } from "next";

// Signed-in screens stay out of search results. Each page redirects guests to
// `/auth` itself, because the session lives in the browser (see AuthContext).
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function ProtectedLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
