import type { Metadata } from "next";
import JoinPage from "@/app/join/page";

const SITE_URL = "https://gazaeduhub.com";

export const metadata: Metadata = {
  title: "طلب عضوية جديدة — مساحة عمل ودراسة مجانية",
  description:
    "قدّم طلبك الرسمي للانضمام المجاني إلى مساحة إديو هب غزة (EduHub Gaza) والحصول على حصة مجانية أسبوعياً (6 ساعات/أسبوع للطلاب، 8 ساعات/أسبوع للمستقلين ضمن 4 أسابيع) مع طاقة شمسية وإنترنت فايبر 100 Mbps.",
  alternates: {
    canonical: `${SITE_URL}/ar/join`,
    languages: {
      en: `${SITE_URL}/join`,
      ar: `${SITE_URL}/ar/join`,
      "x-default": `${SITE_URL}/join`,
    },
  },
  openGraph: {
    title: "طلب عضوية جديدة | إديو هب غزة — EduHub Gaza",
    description:
      "انضم مجاناً إلى مساحة إديو هب غزة: كهرباء شمسية مستمرة، إنترنت فايبر سريع ومقاعد دراسية هادئة للطلاب والمستقلين.",
    url: `${SITE_URL}/ar/join`,
    siteName: "إديو هب غزة | EduHub Gaza",
    locale: "ar_AR",
    alternateLocale: ["en_US"],
    type: "website",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "طلب عضوية جديدة في إديو هب غزة",
      },
    ],
  },
};

const arJoinJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "الرئيسية", item: `${SITE_URL}/ar` },
        { "@type": "ListItem", position: 2, name: "طلب عضوية جديدة", item: `${SITE_URL}/ar/join` },
      ],
    },
    {
      "@type": "WebPage",
      url: `${SITE_URL}/ar/join`,
      name: "طلب عضوية جديدة | إديو هب غزة",
      inLanguage: "ar",
      isPartOf: { "@id": `${SITE_URL}/#website` },
    },
  ],
};

export default function ArabicJoinPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(arJoinJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <JoinPage />
    </>
  );
}
