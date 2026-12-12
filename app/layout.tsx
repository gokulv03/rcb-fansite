import type { Metadata } from "next";
import { Anek_Kannada } from "next/font/google";
import "./globals.css";
import SmoothScroll from "@/components/SmoothScroll";
import BallScrollbar from "@/components/BallScrollbar";

// One family for the whole site. Anek's Latin and Kannada were drawn
// together, so the chant sits properly beside its own translation. The
// width axis supplies the condensed scoreboard cut used for headlines.
const anek = Anek_Kannada({
  subsets: ["latin", "kannada"],
  axes: ["wdth"],
  variable: "--font-anek",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ee Sala Cup Namdu - Royal Challengers Bengaluru",
  description: "This year the cup is ours. A Royal Challengers Bengaluru fan site.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={anek.variable}>
      <body className="antialiased">
        <SmoothScroll />
        <BallScrollbar />
        {children}
      </body>
    </html>
  );
}
