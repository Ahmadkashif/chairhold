import type { Metadata } from "next";
import type { ReactNode } from "react";
import { product } from "@config";
import { env } from "@/server/env";
import "./globals.css";

const description = "Know before the belt loader starts whether a wheelchair goes through the cargo door, what to fold and what to do with the battery. When the plane changes, every plan is checked again.";
export const generateMetadata = (): Metadata => ({
  metadataBase: new URL(env.appUrl), title: { default: `${product.name}: load every wheelchair the right way`, template: `%s | ${product.name}` }, description,
  openGraph: { type: "website", siteName: product.name, images: [{ url: "/share.png", width: 1200, height: 630, alt: "A power chair on a belt loader in front of an open cargo door, both drawn to scale with their heights" }] }, twitter: { card: "summary_large_image" },
});
export const viewport = { themeColor: "#ffcf33" };
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><head><link rel="preload" href="/fonts/b612.woff2" as="font" type="font/woff2" crossOrigin="" /><link rel="preload" href="/fonts/b612-bold.woff2" as="font" type="font/woff2" crossOrigin="" /></head><body>{children}</body></html>;
}
