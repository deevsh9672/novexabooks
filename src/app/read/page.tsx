import { redirect } from "next/navigation";
import { getVerifiedReaderContext } from "@/server/services/auth.service";
import { SecureReader } from "@/components/SecureReader";

export const dynamic = "force-dynamic";

export default async function ReadPage({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string }>;
}) {
  const sp = await searchParams;
  const ctx = await getVerifiedReaderContext();

  if (!ctx && sp.preview !== "1") {
    redirect("/access");
  }

  return <SecureReader previewMode={!ctx && sp.preview === "1"} />;
}
