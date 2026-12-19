import { snapshot } from "@/lib/agents";
import { simulated } from "@/lib/places";
import { Dashboard } from "./dashboard";

export const dynamic = "force-dynamic";

export default async function Home() {
  return <Dashboard initial={await snapshot()} simulated={simulated()} localChat={!process.env.OPENAI_API_KEY?.trim()} demoOrigin={process.env.NEXT_PUBLIC_PUBLIC_URL?.trim() || process.env.DEMO_PUBLIC_ORIGIN || undefined} />;
}
