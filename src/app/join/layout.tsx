import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Apply for Membership | طلب عضوية جديدة",
  description:
    "Apply for 100% free student (6h/week, 24h/month) or freelancer (8h/week, 32h/month) membership at EduHub Gaza—solar-powered desks, 100 Mbps fiber internet, and quiet study halls. قدّم طلبك للانضمام المجاني إلى إديو هب غزة.",
  alternates: {
    canonical: "https://gazaeduhub.com/join",
    languages: {
      en: "https://gazaeduhub.com/join",
      ar: "https://gazaeduhub.com/ar/join",
      "x-default": "https://gazaeduhub.com/join",
    },
  },
  keywords: [
    "EduHub Gaza membership",
    "apply coworking Gaza",
    "free student study hub Gaza",
    "freelancer coworking Gaza",
    "طلب عضوية إديو هب",
    "انضمام EduHub",
    "عضوية إديو هب غزة",
    "مساحة تعليمية مجانية غزة",
  ],
  openGraph: {
    title: "Apply for Membership | طلب عضوية جديدة — EduHub Gaza",
    description:
      "Join EduHub Gaza for free access to solar electricity, 100 Mbps internet, quiet study desks, and community workshops. انضم مجاناً إلى مساحة إديو هب غزة.",
    url: "https://gazaeduhub.com/join",
    siteName: "EduHub Gaza | إديو هب غزة",
    locale: "en_US",
    alternateLocale: ["ar_AR"],
    type: "website",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Apply for Membership at EduHub Gaza | طلب عضوية إديو هب غزة",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Apply for Membership | طلب عضوية إديو هب غزة",
    description:
      "Apply for free student or freelancer membership at EduHub Gaza with continuous solar power and 100 Mbps fiber internet.",
    images: ["/opengraph-image"],
  },
};

const joinBreadcrumbsJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      "@id": "https://gazaeduhub.com/join#breadcrumb",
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
          name: "Apply for Membership | طلب عضوية جديدة",
          item: "https://gazaeduhub.com/join",
        },
      ],
    },
    {
      "@type": "WebPage",
      "@id": "https://gazaeduhub.com/join#webpage",
      url: "https://gazaeduhub.com/join",
      name: "Apply for Membership | طلب عضوية جديدة — EduHub Gaza",
      inLanguage: ["en", "ar"],
      description:
        "Official membership portal for Gaza university students and freelancers to apply for free workspace access at EduHub Gaza.",
      breadcrumb: {
        "@id": "https://gazaeduhub.com/join#breadcrumb",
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

export default function JoinLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(joinBreadcrumbsJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      {children}
    </>
  );
}
