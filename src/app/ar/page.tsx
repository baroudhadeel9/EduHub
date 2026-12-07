import type { Metadata } from "next";
import HomePageClient from "@/components/HomePageClient";

const SITE_URL = "https://gazaeduhub.com";

export const metadata: Metadata = {
  title: {
    absolute: "إديو هب غزة | EduHub Gaza — مساحة عمل مشتركة مجانية وورش عمل للطلاب",
  },
  description:
    "مساحة إديو هب غزة (EduHub Gaza) مساحة عمل مشتركة وملاذ تعليمي مجاني 100% في قلب مدينة غزة للطلاب والمستقلين، توفر طاقة شمسية مستمرة، إنترنت فايبر 100 Mbps، حجز مقاعد دراسية مجانية، وورش عمل تدريبية.",
  alternates: {
    canonical: `${SITE_URL}/ar`,
    languages: {
      en: SITE_URL,
      ar: `${SITE_URL}/ar`,
      "x-default": SITE_URL,
    },
  },
  keywords: [
    "إديو هب",
    "إديو هب غزة",
    "غزة إديو هب",
    "اديو هب",
    "ايديو هب",
    "مساحة عمل مجانية غزة",
    "مساحة عمل مشتركة غزة",
    "مساحة دراسية مجانية غزة",
    "مساحة تعليمية غزة",
    "حجز مقاعد طلاب غزة",
    "ورش عمل مجانية غزة",
    "طاقة شمسية وإنترنت غزة",
    "ملاذ تعليمي للطلاب غزة",
    "EduHub Gaza",
    "Free Coworking Gaza",
  ],
  openGraph: {
    title: "إديو هب غزة | EduHub Gaza — مساحة عمل مشتركة مجانية وورش عمل للطلاب",
    description:
      "مساحة عمل مشتركة وملاذ تعليمي مجاني 100% للطلاب والمستقلين في غزة: طاقة شمسية مستمرة، إنترنت فايبر 100 Mbps، مقاعد دراسية هادئة، وورش عمل تخصصية.",
    url: `${SITE_URL}/ar`,
    siteName: "إديو هب غزة | EduHub Gaza",
    locale: "ar_AR",
    alternateLocale: ["en_US"],
    type: "website",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "إديو هب غزة | EduHub Gaza — مساحة عمل مشتركة ودراسة مجانية",
      },
      {
        url: "/images/hero-main.jpg",
        width: 1024,
        height: 768,
        alt: "القاعة الرئيسية لمركز إديو هب غزة التعليمي",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "إديو هب غزة | مساحة عمل مشتركة ودراسة مجانية للطلاب في غزة",
    description:
      "طاقة شمسية مستمرة وإنترنت فايبر 100 Mbps ومقاعد دراسية مجانية للطلاب والمستقلين في قلب مدينة غزة.",
    images: ["/opengraph-image"],
  },
};

const arJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": ["EducationalOrganization", "LocalBusiness"],
      "@id": `${SITE_URL}/#organization`,
      name: "إديو هب غزة | EduHub Gaza",
      alternateName: [
        "إديو هب",
        "إديو هب غزة",
        "غزة إديو هب",
        "اديو هب",
        "ايديو هب",
        "EduHub Gaza",
      ],
      url: `${SITE_URL}/ar`,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/images/logo.png`,
        width: 463,
        height: 163,
      },
      image: [
        `${SITE_URL}/images/hero-main.jpg`,
        `${SITE_URL}/images/hero-workspace.jpg`,
      ],
      description:
        "مساحة إديو هب غزة مشروع مجتمعي غير ربحي ومجاني 100% يوفر للطلاب الجامعيين والمستقلين في غزة طاقة شمسية مستمرة، إنترنت فائق السرعة 100 Mbps، مقاعد دراسية مجهزة وورش عمل تدريبية.",
      email: "eduhubgaza@gmail.com",
      priceRange: "مجاني ($0)",
      isAccessibleForFree: true,
      areaServed: {
        "@type": "Place",
        name: "مدينة غزة، قطاع غزة",
      },
      address: {
        "@type": "PostalAddress",
        streetAddress: "شارع الوحدة، عمارة سندس، طابق 1",
        addressLocality: "Gaza City",
        addressRegion: "Gaza Strip",
        addressCountry: "PS",
      },
      openingHoursSpecification: [
        {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: [
            "Saturday",
            "Sunday",
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
          ],
          opens: "09:00",
          closes: "16:00",
        },
      ],
      sameAs: [
        "https://www.instagram.com/gaza_edhub",
        "https://www.linkedin.com/company/gaza-edu-hub/",
        "https://www.facebook.com/share/1BrEBigQbH/",
        "https://www.zeffy.com/en-US/donation-form/gaza-education-hub",
      ],
    },
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/ar#webpage`,
      url: `${SITE_URL}/ar`,
      name: "إديو هب غزة | EduHub Gaza — مساحة عمل مشتركة مجانية وورش عمل للطلاب",
      inLanguage: "ar",
      isPartOf: {
        "@id": `${SITE_URL}/#website`,
      },
      about: {
        "@id": `${SITE_URL}/#organization`,
      },
      breadcrumb: {
        "@id": `${SITE_URL}/ar#breadcrumb`,
      },
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${SITE_URL}/ar#breadcrumb`,
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "الرئيسية",
          item: `${SITE_URL}/ar`,
        },
      ],
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/ar#faqpage`,
      inLanguage: "ar",
      mainEntity: [
        {
          "@type": "Question",
          name: "هل حجز المقاعد والإنترنت مجاني تماماً للطلاب؟",
          acceptedAnswer: {
            "@type": "Answer",
            text: "نعم، حجز المقاعد والكهرباء والإنترنت مجاني 100% لجميع طلاب الجامعات والخريجين والمستقلين.",
          },
        },
        {
          "@type": "Question",
          name: "كيف أصل للمركز وما هي شروط الحجز الأساسية؟",
          acceptedAnswer: {
            "@type": "Answer",
            text: "يقع المركز في شارع الوحدة في عمارة سندس (طابق 1). شروط الحجز تتطلب التسجيل المسبق عبر الموقع لإصدار كود الدخول والالتزام بمواعيد الفترات المحجوزة لإتاحة الفرصة للجميع.",
          },
        },
        {
          "@type": "Question",
          name: "كيف يمكنني التبرع والتأكد من وصول الدعم للمركز مباشرة؟",
          acceptedAnswer: {
            "@type": "Answer",
            text: "يمكنك التبرع مباشرة عبر منصة Zeffy الرسمية الخالية من أي رسوم استقطاع 0%، حيث تصل جميع التبرعات مباشرة لحساب المبادرة لشراء الوقود، صيانة الطاقة الشمسية واشتراكات الإنترنت عالي السرعة.",
          },
        },
        {
          "@type": "Question",
          name: "ماذا تفعلون في حال حدوث طارئ أو انقطاع غير متوقع؟",
          acceptedAnswer: {
            "@type": "Answer",
            text: "يمتلك المركز منظومة طاقة مع مولدات لضمان استمرار الخدمة والكهرباء والإنترنت بنسبة 100% دون أي توقف.",
          },
        },
      ],
    },
  ],
};

export default function ArabicHomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(arJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <HomePageClient />
    </>
  );
}
