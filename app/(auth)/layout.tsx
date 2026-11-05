import type { Metadata } from "next";

// Sign-in / password-reset screens stay out of search results.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
