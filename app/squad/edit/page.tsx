import type { Metadata } from "next";
import { readSquad, storedIn } from "@/lib/squad-store";
import SquadEditor from "@/components/SquadEditor";

export const metadata: Metadata = {
  title: "Update the squad",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function Page() {
  return <SquadEditor first={await readSquad()} storedIn={storedIn} />;
}
