import Link from "next/link";

/** The ForgeSight mark is an asset tag: a black square around a 3x3 code, like the AR markers. */
export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg className="brand-mark" width={size} height={size} viewBox="0 0 6 6" aria-hidden="true" shapeRendering="crispEdges">
      <path d="M0 0h6v6H0z M1.5 1.5v3h3v-3z" fill="currentColor" fillRule="evenodd" />
      <path d="M1.5 1.5h1v1h-1z M1.5 3.5h1v1h-1z M3.5 2.5h1v1h-1z M2.5 3.5h1v1h-1z" fill="currentColor" />
    </svg>
  );
}

export function Brand() {
  return (
    <Link className="brand" href="/">
      <BrandMark />
      <span className="brand-name">ForgeSight</span>
    </Link>
  );
}
