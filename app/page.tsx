import Navbar from "@/components/Navbar";
import Opening from "@/components/Opening";
import Home from "@/components/Home";
import Legends from "@/components/Legends";
import Squad from "@/components/Squad";
import Fixtures from "@/components/Fixtures";
import Gallery from "@/components/Gallery";
import Widget from "@/components/Widget";
import Voices from "@/components/Voices";
import Footer from "@/components/Footer";

export default function Page() {
  return (
    <main id="page-main">
      <Navbar />
      <Opening>
        <Home />
      </Opening>
      <Legends />
      <Squad />
      <Fixtures />
      <Widget />
      <Gallery />
      <Voices />
      <Footer />
    </main>
  );
}
