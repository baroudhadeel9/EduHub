import type { Metadata } from "next";
import VisitorPassPage from "@/app/visit/page";

const SITE_URL = "https://gazaeduhub.com";

export const metadata: Metadata = {
  title: "تصريح زيارة استثنائية (ليوم واحد) — امتحانات ومقابلات",
  description:
    "اطلب تصريح زيارة مؤقت ليوم واحد مجاناً في مساحة إديو هب غزة (EduHub Gaza) لتقديم امتحان إلكتروني، حضور مقابلة عمل عن بعد، أو شحن الحاسوب وإنجاز مهامك العاجلة.",
  alternates: {
    canonical: `${SITE_URL}/ar/visit`,
    languages: {
      en: `${SITE_URL}/visit`,
      ar: `${SITE_URL}/ar/visit`,
      "x-default": `${SITE_URL}/visit`,
    },
  },
  openGraph: {
    title: "تصريح زيارة استثنائية ليوم واحد | إديو هب غزة",
    description:
      "تصريح زيارة مجاني ليوم واحد في غزة للامتحانات الإلكترونية والمقابلات والدراسة بإنترنت سريع وطاقة مستمرة.",
    url: `${SITE_URL}/ar/visit`,
    siteName: "إديو هب غزة | EduHub Gaza",
    locale: "ar_AR",
    alternateLocale: ["en_US"],
    type: "website",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "تصريح زيارة ليوم واحد في إديو هب غزة",
      },
    ],
  },
};

const arVisitJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "الرئيسية", item: `${SITE_URL}/ar` },
        { "@type": "ListItem", position: 2, name: "تصريح زيارة ليوم واحد", item: `${SITE_URL}/ar/visit` },
      ],
    },
    {
      "@type": "WebPage",
      url: `${SITE_URL}/ar/visit`,
      name: "تصريح زيارة استثنائية ليوم واحد | إديو هب غزة",
      inLanguage: "ar",
      isPartOf: { "@id": `${SITE_URL}/#website` },
    },
  ],
};

export default function ArabicVisitPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(arVisitJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <VisitorPassPage />
    </>
  );
}
