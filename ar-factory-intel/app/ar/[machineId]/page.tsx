import { ARExperience } from "@/components/ARExperience";

export default function ARPage({ params }: { params: { machineId: string } }) {
  return <ARExperience machineId={decodeURIComponent(params.machineId)} />;
}
