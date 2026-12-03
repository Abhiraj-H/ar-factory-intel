import Link from "next/link";
import { BrandMark } from "./Brand";
import { PLANT_MARKER_ID } from "@/lib/markers";
import { PLANT_NAME, PLANT_SITE, lineIds, locationOf, machineSpecs, specFor } from "@/lib/plant";

/** A printable asset tag: the AR code plus the data a technician expects on an equipment label. */
export function AssetTag({ targetId, links = false }: { targetId: string; links?: boolean }) {
  const isPlant = targetId === PLANT_MARKER_ID;
  const spec = specFor(targetId);
  const name = isPlant ? `${PLANT_NAME} floor` : spec?.name ?? targetId;
  return (
    <article className="asset-tag">
      <header className="asset-tag-head">
        <span>
          <BrandMark size={16} />
          ForgeSight asset tag
        </span>
        <span>{isPlant ? "Plant" : targetId}</span>
      </header>
      <img src={`/markers/${targetId}.svg`} alt={`AR tag for ${name}`} width={480} height={480} />
      <div className="asset-tag-body">
        <h2>{name}</h2>
        <dl>
          {isPlant ? (
            <>
              <dt>Site</dt>
              <dd>{PLANT_SITE}</dd>
              <dt>Shows</dt>
              <dd>All {lineIds.length} lines and {machineSpecs.length} machines</dd>
            </>
          ) : spec ? (
            <>
              <dt>{spec.line ? "Line" : "Area"}</dt>
              <dd>{locationOf(spec).replace(/^Line /, "")}</dd>
              <dt>Model</dt>
              <dd>{spec.model}</dd>
              <dt>Serial</dt>
              <dd>{spec.serial}</dd>
            </>
          ) : null}
        </dl>
      </div>
      {links && (
        <div className="asset-tag-links">
          <Link className="button button-quiet button-small" href={`/marker/${targetId}`}>Full size</Link>
          <Link className="button button-quiet button-small" href={`/twin/${targetId}`}>3D twin</Link>
        </div>
      )}
    </article>
  );
}
