import { MetadataRoute } from "next";

const BASE_URL = "https://gazaeduhub.com";
const LAST_MODIFIED = new Date("2026-12-07T00:00:00.000Z");

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: BASE_URL,
      lastModified: LAST_MODIFIED,
      changeFrequency: "daily",
      priority: 1.0,
      alternates: {
        languages: {
          en: BASE_URL,
          ar: `${BASE_URL}/ar`,
        },
      },
      images: [
        `${BASE_URL}/images/hero-main.jpg`,
        `${BASE_URL}/images/hero-workspace.jpg`,
        `${BASE_URL}/images/hero-focus.jpg`,
        `${BASE_URL}/images/hero-closeup.jpg`,
        `${BASE_URL}/images/logo.png`,
      ],
      videos: [
        {
          title: "Opening Day at EduHub Gaza | اليوم الافتتاحي لإديو هب غزة",
          thumbnail_loc: `${BASE_URL}/images/hero-main.jpg`,
          description:
            "Opening day highlights from EduHub Gaza free educational sanctuary and coworking space powered by solar energy and 100 Mbps fiber internet.",
          content_loc: `${BASE_URL}/videos/opening-day.mp4`,
          publication_date: "2026-03-01T09:00:00+02:00",
          family_friendly: "yes",
        },
      ],
    },
    {
      url: `${BASE_URL}/ar`,
      lastModified: LAST_MODIFIED,
      changeFrequency: "daily",
      priority: 1.0,
      alternates: {
        languages: {
          en: BASE_URL,
          ar: `${BASE_URL}/ar`,
        },
      },
      images: [
        `${BASE_URL}/images/hero-main.jpg`,
        `${BASE_URL}/images/hero-workspace.jpg`,
        `${BASE_URL}/images/logo.png`,
      ],
    },
    {
      url: `${BASE_URL}/join`,
      lastModified: LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.9,
      alternates: {
        languages: {
          en: `${BASE_URL}/join`,
          ar: `${BASE_URL}/ar/join`,
        },
      },
      images: [`${BASE_URL}/images/hero-main.jpg`],
    },
    {
      url: `${BASE_URL}/ar/join`,
      lastModified: LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.9,
      alternates: {
        languages: {
          en: `${BASE_URL}/join`,
          ar: `${BASE_URL}/ar/join`,
        },
      },
      images: [`${BASE_URL}/images/hero-main.jpg`],
    },
    {
      url: `${BASE_URL}/visit`,
      lastModified: LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.8,
      alternates: {
        languages: {
          en: `${BASE_URL}/visit`,
          ar: `${BASE_URL}/ar/visit`,
        },
      },
      images: [`${BASE_URL}/images/hero-workspace.jpg`],
    },
    {
      url: `${BASE_URL}/ar/visit`,
      lastModified: LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.8,
      alternates: {
        languages: {
          en: `${BASE_URL}/visit`,
          ar: `${BASE_URL}/ar/visit`,
        },
      },
      images: [`${BASE_URL}/images/hero-workspace.jpg`],
    },
  ];
}
