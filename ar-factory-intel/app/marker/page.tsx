import type { Metadata } from "next";
import { AssetTag } from "@/components/AssetTag";
import { PrintButton } from "@/components/PrintButton";
import { SiteHeader } from "@/components/SiteHeader";
import { markerTargets } from "@/lib/markers";

const numbers = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

export const metadata: Metadata = { title: "Asset tags" };

export default function AssetTagsPage() {
  return (
    <>
      <SiteHeader current="tags" />
      <main className="tags-page">
        <div className="tags-intro">
          <div>
            <h1>Asset tags</h1>
            <p>
              One tag per machine, plus the plant tag that shows the whole floor. Print at 100% scale, or open a tag full size on a
              second screen. The scanner recognises all {numbers[markerTargets.length] ?? markerTargets.length} at once; keep the whole black square flat and in view.
            </p>
          </div>
          <PrintButton>Print all tags</PrintButton>
        </div>
        <div className="tag-grid">
          {markerTargets.map((target) => (
            <AssetTag key={target.targetId} targetId={target.targetId} links />
          ))}
        </div>
      </main>
    </>
  );
}
