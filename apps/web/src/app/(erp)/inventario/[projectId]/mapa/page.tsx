"use client";

import { useParams } from "next/navigation";
import { LotMap } from "@/components/lot-map";

export default function MapaPage() {
  const params = useParams<{ projectId: string }>();
  return <LotMap projectId={Number(params.projectId)} />;
}
