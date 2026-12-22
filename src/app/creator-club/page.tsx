import type { Metadata } from "next";
import { CreatorClubApp } from "@/components/CreatorClubApp";
import { brandConfig } from "@/config/brand";

export const metadata: Metadata = {
  title: `Creator Club — Earn 20% Commission | ${brandConfig.name}`,
  description:
    "Promote Novexabooks on Instagram, Facebook & YouTube and earn 20% commission (₹26.95) on every ₹159 digital book sale.",
};

export default function CreatorClubPage() {
  return <CreatorClubApp />;
}
