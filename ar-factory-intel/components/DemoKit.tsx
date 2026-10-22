"use client";

import { useEffect, useState } from "react";
import { Printer, Snowflake } from "lucide-react";
import { DEMO_INCIDENT } from "@/lib/sim/engine";
import { plantActions, useMachine } from "@/lib/sim/store";
import QRCode from "qrcode";

/** How to run the AR demo, with a code examiners can scan to open the scanner on their own phone. */
export function DemoKit() {
  const demoMachine = useMachine(DEMO_INCIDENT.machineId);
  const demoBusy = !demoMachine || demoMachine.state === "fault" || demoMachine.state === "maintenance" || demoMachine.condition !== null;
  const [qr, setQr] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  useEffect(() => {
    const scanUrl = `${window.location.origin}/scan`;
    setUrl(scanUrl);
    QRCode.toString(scanUrl, { type: "svg", margin: 0, color: { dark: "#1c1e1d", light: "#00000000" } })
      .then(setQr)
      .catch(() => setQr(null));
  }, []);

  return (
    <section className="plate demo-kit" aria-labelledby="demo-title">
      <div className="demo-copy">
        <h2 id="demo-title">See a machine in AR</h2>
        <ol className="demo-steps">
          <li>
            <span>
              <strong>Print the asset tags</strong> or open one on a second screen. Each machine has its own, plus one for the whole plant.
            </span>
          </li>
          <li>
            <span>
              <strong>Scan the code with a phone</strong> to open the scanner, and allow the camera.
            </span>
          </li>
          <li>
            <span>
              <strong>Point it at a tag.</strong> The machine&apos;s live 3D twin stands on it. Try simulating a fault, then follow the guided repair.
            </span>
          </li>
        </ol>
        <div className="control-row">
          <a className="button button-quiet" href="/marker">
            <Printer size={18} aria-hidden="true" />
            Asset tags
          </a>
          {/* For the presenter: start the Laser Cutter overheating on this screen now. It also fails
              by itself every 12 minutes on every device. */}
          <button type="button" className="button button-quiet" disabled={demoBusy} onClick={() => plantActions.startCondition(DEMO_INCIDENT.machineId, "coolant")}>
            <Snowflake size={18} aria-hidden="true" />
            {demoMachine && demoBusy ? `${demoMachine.name} is already down` : "Trigger demo fault"}
          </button>
        </div>
      </div>
      <figure className="demo-qr">
        {qr ? <span className="demo-qr-code" dangerouslySetInnerHTML={{ __html: qr }} /> : <span className="demo-qr-code" />}
        <figcaption className="stamp">{url.replace(/^https?:\/\//, "")}</figcaption>
      </figure>
    </section>
  );
}
