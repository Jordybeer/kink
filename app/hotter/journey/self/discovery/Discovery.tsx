"use client";

import Discovery from "@/app/_flow/Discovery";
import { useJourney } from "../../JourneyProvider";

export default function LegacyDiscovery() {
  const {theme}=useJourney();
  return <Discovery theme={theme}/>;
}
