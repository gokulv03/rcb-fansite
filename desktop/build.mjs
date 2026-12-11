// npm run widget: builds the Windows app and puts it where the site serves it from.
// Needs the .NET SDK. The pictures it packs are already in desktop/app/props and
// desktop/app/ball; npm run widget:shoot takes the props again after a model changes.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

process.chdir(fileURLToPath(new URL(".", import.meta.url)));
await build({
  absWorkingDir: process.cwd(),
  entryPoints: ["wallpaper/main.ts"],
  outfile: "wallpaper/wallpaper.js",
  bundle: true,
  minify: true,
  target: "chrome120",
  define: { "process.env.NODE_ENV": '"production"' },
});
execFileSync("dotnet", ["build", "app/Namde.csproj", "-c", "Release", "-nologo", "-v", "q"], { stdio: "inherit" });
mkdirSync("../public/downloads", { recursive: true });
copyFileSync("app/bin/Release/net48/Namde.exe", "../public/downloads/Namde.exe");
console.log("Namde.exe", (statSync("../public/downloads/Namde.exe").size / 1e6).toFixed(1), "MB");
