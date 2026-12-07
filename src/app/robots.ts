import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/ar",
          "/join",
          "/ar/join",
          "/visit",
          "/ar/visit",
          "/opengraph-image",
          "/llms.txt",
          "/eduhubgaza2026indexnow.txt",
        ],
        disallow: [
          "/admin",
          "/admin/*",
          "/member",
          "/member/*",
          "/login",
          "/set-password",
          "/api/*",
        ],
      },
    ],
    sitemap: "https://gazaeduhub.com/sitemap.xml",
    host: "https://gazaeduhub.com",
  };
}
