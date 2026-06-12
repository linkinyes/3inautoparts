import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/supplier/", "/admin/"],
      },
    ],
    sitemap: "https://3inautoparts.com/sitemap.xml",
  };
}