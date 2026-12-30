"use client";

import Discovery from "@/app/_flow/Discovery";
import { useJourney } from "../../JourneyProvider";

export default function LegacyDiscovery() {
  const {theme,discoverySettings}=useJourney();
  return <Discovery theme={theme} paused={discoverySettings}/>;
}
