import { AlarmStrip } from "@/components/AlarmStrip";
import { DemoKit } from "@/components/DemoKit";
import { EventLog } from "@/components/EventLog";
import { LineSection, UtilitySection } from "@/components/LineSection";
import { PlantStats } from "@/components/PlantStats";
import { SiteHeader } from "@/components/SiteHeader";
import { lineIds } from "@/lib/plant";

export default function PlantBoardPage() {
  return (
    <>
      <SiteHeader current="board">
        <PlantStats />
      </SiteHeader>
      <main className="board">
        <h1 className="visually-hidden">Plant board</h1>
        <div className="board-top">
          <AlarmStrip />
          <EventLog />
        </div>
        {lineIds.map((line) => (
          <LineSection key={line} line={line} />
        ))}
        <UtilitySection />
        <DemoKit />
      </main>
    </>
  );
}
