import { redirect } from "next/navigation";
import { getVerifiedReaderContext } from "@/server/services/auth.service";
import { SecureReader } from "@/components/SecureReader";

export const dynamic = "force-dynamic";

export default async function ReadPage() {
  const ctx = await getVerifiedReaderContext();
  if (!ctx) {
    redirect("/access");
  }

  return <SecureReader />;
}
