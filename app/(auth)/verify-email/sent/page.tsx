import VerifyEmailSent from "../../components/VerifyEmailSent";

export default async function VerifyEmailSentPage({ searchParams }: { searchParams: Promise<{ returnTo?: string | string[] }> }) {
  const { returnTo: value } = await searchParams;
  const returnTo = Array.isArray(value) ? value[0] : value;
  const safeReturnTo = returnTo?.startsWith("/") && !returnTo.startsWith("//") && !returnTo.startsWith("/auth") ? returnTo : "/";
  return <VerifyEmailSent returnTo={safeReturnTo} />;
}
