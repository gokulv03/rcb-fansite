import Navbar from "@/components/Navbar";
import StadiumFilm from "@/components/StadiumFilm";
import MatchCentre from "@/components/MatchCentre";
import TitleSeasons from "@/components/TitleSeasons";
import HallOfLegends from "@/components/HallOfLegends";
import SquadGrid from "@/components/SquadGrid";
import WallpapersVault from "@/components/WallpapersVault";
import FanMessagesWall from "@/components/FanMessagesWall";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <main id="page-main">
      <Navbar />
      <StadiumFilm />
      <TitleSeasons />
      <MatchCentre />
      <HallOfLegends />
      <SquadGrid />
      <WallpapersVault />
      <FanMessagesWall />
      <Footer />
    </main>
  );
}
