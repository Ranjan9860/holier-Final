import VerifyEmail from "../components/VerifyEmail";

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ id?: string; expires?: string; signature?: string }> }) {
  const { id = "", expires = "", signature = "" } = await searchParams;
  return <VerifyEmail id={id} expires={expires} signature={signature} />;
}
