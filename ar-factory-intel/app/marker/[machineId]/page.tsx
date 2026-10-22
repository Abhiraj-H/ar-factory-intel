import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ScanLine } from "lucide-react";
import { AssetTag } from "@/components/AssetTag";
import { PrintButton } from "@/components/PrintButton";
import { SiteHeader } from "@/components/SiteHeader";
import { markerTargets } from "@/lib/markers";

type Props = { params: { machineId: string } };

const resolve = (id: string) => {
  const targetId = decodeURIComponent(id).toUpperCase();
  return markerTargets.some((target) => target.targetId === targetId) ? targetId : null;
};

export function generateStaticParams() {
  return markerTargets.map((target) => ({ machineId: target.targetId }));
}

export function generateMetadata({ params }: Props): Metadata {
  const targetId = resolve(params.machineId);
  return targetId ? { title: `${targetId} tag` } : {};
}

export default function AssetTagPage({ params }: Props) {
  const targetId = resolve(params.machineId);
  if (!targetId) notFound();
  return (
    <>
      <SiteHeader current="tags" />
      <main className="single-tag">
        <AssetTag targetId={targetId} />
        <div className="control-row">
          <PrintButton>Print this tag</PrintButton>
          <a className="button button-quiet" href="/scan">
            <ScanLine size={18} aria-hidden="true" />
            Open scanner
          </a>
        </div>
      </main>
    </>
  );
}
