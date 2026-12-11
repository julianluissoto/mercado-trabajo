import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/email";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/publicar", "/mi-panel", "/favoritos", "/pedidos", "/cuenta", "/admin", "/ingresar"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
