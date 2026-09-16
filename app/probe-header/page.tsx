import PageTransition from "@/components/PageTransition";
import Probe from "./probe";

export default function HeaderProbe() {
  return (
    <PageTransition className="bg-page text-ink">
      <div className="mx-auto max-w-5xl px-4 py-10 xl:max-w-6xl 2xl:max-w-7xl">
        <Probe />
      </div>
    </PageTransition>
  );
}
