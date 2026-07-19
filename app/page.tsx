import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import ChantTicker from "@/components/ChantTicker";
import MatchCentre from "@/components/MatchCentre";
import TheWait from "@/components/TheWait";
import TheFinal from "@/components/TheFinal";
import SeasonTimeline from "@/components/SeasonTimeline";
import HallOfLegends from "@/components/HallOfLegends";
import SquadGrid from "@/components/SquadGrid";
import WallpapersVault from "@/components/WallpapersVault";
import FanMessagesWall from "@/components/FanMessagesWall";
import Footer from "@/components/Footer";
import SectionDivider from "@/components/SectionDivider";

export default function Home() {
  return (
    <main id="page-main">
      <Navbar />
      <Hero />
      <ChantTicker />
      <MatchCentre />
      {/* Gutters alternate lean and steepen toward the title, so the page
          reads as a sequence of panels rather than a stack of sections. */}
      <SectionDivider cut="fall" />
      <TheWait />
      {/* The heartbreak pays off immediately into the title. */}
      <SectionDivider cut="steep" />
      <TheFinal />
      <SectionDivider cut="rise" />
      <SeasonTimeline />
      <SectionDivider cut="split" />
      <HallOfLegends />
      <SectionDivider cut="rise" />
      <SquadGrid />
      <SectionDivider cut="shallow" />
      <WallpapersVault />
      <SectionDivider cut="fall" />
      <FanMessagesWall />
      <Footer />
    </main>
  );
}
