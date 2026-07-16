import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import ChantTicker from "@/components/ChantTicker";
import MatchCentre from "@/components/MatchCentre";
import TheWait from "@/components/TheWait";
import SeasonTimeline from "@/components/SeasonTimeline";
import HonoursShowcase from "@/components/HonoursShowcase";
import HallOfLegends from "@/components/HallOfLegends";
import SquadGrid from "@/components/SquadGrid";
import WallpapersVault from "@/components/WallpapersVault";
import FanMessagesWall from "@/components/FanMessagesWall";
import Footer from "@/components/Footer";
import ViratMode from "@/components/ViratMode";
import SectionDivider from "@/components/SectionDivider";

export default function Home() {
  return (
    <main>
      <Navbar />
      <Hero />
      <ChantTicker />
      <MatchCentre />
      <SectionDivider />
      <TheWait />
      <SectionDivider />
      <SeasonTimeline />
      <SectionDivider />
      <HonoursShowcase />
      <SectionDivider />
      <HallOfLegends />
      <SectionDivider />
      <SquadGrid />
      <SectionDivider />
      <WallpapersVault />
      <SectionDivider />
      <FanMessagesWall />
      <Footer />
      <ViratMode />
    </main>
  );
}
