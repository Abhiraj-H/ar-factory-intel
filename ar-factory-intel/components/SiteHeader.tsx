import Link from "next/link";
import { ScanLine } from "lucide-react";
import { Brand } from "./Brand";
import { PLANT_NAME, PLANT_SITE } from "@/lib/plant";

type Section = "board" | "twin" | "tags";

const links: { section: Section; href: string; label: string }[] = [
  { section: "board", href: "/", label: "Plant board" },
  { section: "twin", href: "/twin/PLANT", label: "Digital twin" },
  { section: "tags", href: "/marker", label: "Asset tags" },
];

/** The plant header plate: identity and navigation, with live plant figures when a page has them. */
export function SiteHeader({ current, children }: { current?: Section; children?: React.ReactNode }) {
  return (
    <header className="site-header">
      <div className="site-header-row">
        <Brand />
        <p className="site-plant">
          {PLANT_NAME} <span>{PLANT_SITE}</span>
        </p>
        <nav className="site-nav" aria-label="Sections">
          {links.map((link) => (
            <Link key={link.section} href={link.href} aria-current={current === link.section ? "page" : undefined}>
              {link.label}
            </Link>
          ))}
        </nav>
        {/* A full page load, so the camera and AR engine start and stop cleanly. */}
        <a className="button button-light" href="/scan">
          <ScanLine size={18} aria-hidden="true" />
          Open scanner
        </a>
      </div>
      {children}
    </header>
  );
}
