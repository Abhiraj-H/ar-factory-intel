import { redirect } from "next/navigation";

// Older links pointed at one scanner per machine; the scanner now recognises every tag.
export default function LegacyScannerPage() {
  redirect("/scan");
}
