import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

const PAGES = ["/", "/docs", "/about", "/contact", "/privacy", "/terms", "/login", "/signup"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((path) => ({ url: new URL(path, siteUrl).toString() }));
}
