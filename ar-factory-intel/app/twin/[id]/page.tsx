import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { TwinWorkspace } from "@/components/TwinWorkspace";
import { PLANT_MARKER_ID, markerTargets } from "@/lib/markers";
import { specFor } from "@/lib/plant";

type Props = { params: { id: string } };

const resolve = (id: string) => {
  const targetId = decodeURIComponent(id).toUpperCase();
  return markerTargets.some((target) => target.targetId === targetId) ? targetId : null;
};

export function generateStaticParams() {
  return markerTargets.map((target) => ({ id: target.targetId }));
}

export function generateMetadata({ params }: Props): Metadata {
  const targetId = resolve(params.id);
  if (!targetId) return {};
  return { title: targetId === PLANT_MARKER_ID ? "Plant twin" : `${specFor(targetId)?.name} twin` };
}

export default function TwinPage({ params }: Props) {
  const targetId = resolve(params.id);
  if (!targetId) notFound();
  return (
    <>
      <SiteHeader current="twin" />
      <TwinWorkspace targetId={targetId} />
    </>
  );
}
