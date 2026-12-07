import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "1-Day Visitor Pass | تصريح زيارة ليوم واحد",
  description:
    "Request a free 1-day visitor pass at EduHub Gaza for urgent university exams, remote job interviews, or charging laptops with 100 Mbps internet and solar power. تصريح زيارة مؤقت ليوم واحد في إديو هب غزة.",
  alternates: {
    canonical: "https://gazaeduhub.com/visit",
    languages: {
      en: "https://gazaeduhub.com/visit",
      ar: "https://gazaeduhub.com/ar/visit",
      "x-default": "https://gazaeduhub.com/visit",
    },
  },
  keywords: [
    "EduHub Gaza visitor pass",
    "1 day coworking pass Gaza",
    "online exam space Gaza",
    "remote job interview Gaza",
    "تصريح زيارة إديو هب",
    "زيارة EduHub Gaza",
    "امتحان إلكتروني غزة إديو هب",
    "مقابلة عمل عن بعد غزة",
  ],
  openGraph: {
    title: "1-Day Visitor Pass | تصريح زيارة ليوم واحد — EduHub Gaza",
    description:
      "Temporary 1-day workspace access in Gaza City for urgent online exams, interviews, and study sessions. تصريح زيارة مؤقت لغير الأعضاء في إديو هب غزة.",
    url: "https://gazaeduhub.com/visit",
    siteName: "EduHub Gaza | إديو هب غزة",
    locale: "en_US",
    alternateLocale: ["ar_AR"],
    type: "website",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "1-Day Visitor Pass at EduHub Gaza | تصريح زيارة إديو هب غزة",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "1-Day Visitor Pass | تصريح زيارة ليوم واحد — EduHub Gaza",
    description:
      "Request a temporary 1-day pass for urgent exams, interviews, or high-speed internet workspace access in Gaza.",
    images: ["/opengraph-image"],
  },
};

const visitBreadcrumbsJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      "@id": "https://gazaeduhub.com/visit#breadcrumb",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home | الرئيسية",
          item: "https://gazaeduhub.com",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "1-Day Visitor Pass | تصريح زيارة ليوم واحد",
          item: "https://gazaeduhub.com/visit",
        },
      ],
    },
    {
      "@type": "WebPage",
      "@id": "https://gazaeduhub.com/visit#webpage",
      url: "https://gazaeduhub.com/visit",
      name: "1-Day Visitor Pass | تصريح زيارة ليوم واحد — EduHub Gaza",
      inLanguage: ["en", "ar"],
      description:
        "Request a free temporary 1-day visitor pass at EduHub Gaza for urgent exams, interviews, or charging laptops.",
      breadcrumb: {
        "@id": "https://gazaeduhub.com/visit#breadcrumb",
      },
      isPartOf: {
        "@type": "WebSite",
        "@id": "https://gazaeduhub.com/#website",
        url: "https://gazaeduhub.com",
        name: "EduHub Gaza | إديو هب غزة",
      },
    },
  ],
};

export default function VisitLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(visitBreadcrumbsJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      {children}
    </>
  );
}
