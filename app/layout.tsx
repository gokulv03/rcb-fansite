import type { Metadata } from "next";
import { Inter, Space_Mono, Anton, Noto_Sans_Kannada } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import SmoothScroll from "@/components/SmoothScroll";
import BallScrollbar from "@/components/BallScrollbar";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

// Jedar — custom display face for the hero title.
const jedar = localFont({
  src: "./fonts/Jedar.ttf",
  variable: "--font-display",
  display: "swap",
});

// Space Mono — chapter markers, labels, and archive chrome.
const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-mono",
  display: "swap",
});

// Anton — the impact face. Heavy condensed gothic is the type class anime
// title cards and manga sound effects are set in; it carries the shouted
// moments the editorial serif can't.
const anton = Anton({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-impact",
  display: "swap",
});

// Noto Sans Kannada — for the chant in its own script. Sits where a manga
// page would run vertical kana, but in the language the stand actually sings.
const kannada = Noto_Sans_Kannada({
  subsets: ["kannada"],
  weight: ["400", "700"],
  variable: "--font-kannada",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ee Sala Cup Namde - Royal Challengers Bangalore",
  description: "This year the cup is ours. Royal Challengers Bangalore fan site.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${jedar.variable} ${spaceMono.variable} ${anton.variable} ${kannada.variable} antialiased`}>
        <SmoothScroll />
        <BallScrollbar />
        {children}
        {/* printed-stock screentone over the whole page */}
        <div className="page-tone" aria-hidden="true" />
      </body>
    </html>
  );
}
