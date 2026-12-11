import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt = "Petal & Papers — Handmade & Personalized Gifts";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Default social-share card (WhatsApp, Facebook, LinkedIn, X, iMessage…) for
// every page that doesn't supply its own image: the logo on the brand cream.
export default async function OpenGraphImage() {
  const logo = await readFile(join(process.cwd(), "public", "brand", "logo-full.png"));
  const src = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#fdf7eb",
          border: "18px solid #f3e6d2",
          padding: 48,
          textAlign: "center",
        }}
      >
        {/* logo-full.png is 929×648 */}
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain <img> only */}
        <img src={src} width={557} height={389} alt="" />
        <div style={{ display: "flex", width: 120, height: 2, background: "#d9a58a", marginTop: 28 }} />
        <div style={{ display: "flex", fontSize: 34, marginTop: 24, color: "#6b3a26", fontFamily: "serif" }}>
          Handmade &amp; personalized gifts, delivered across India
        </div>
      </div>
    ),
    { ...size },
  );
}
