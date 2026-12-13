import type { Metadata } from "next";
import HomePageClient from "@/components/HomePageClient";

const SITE_URL = "https://gazaeduhub.com";

export const metadata: Metadata = {
  title: {
    absolute: "EduHub Gaza | إديو هب غزة — Free Coworking, Solar Study Hub & Workshops",
  },
  description:
    "EduHub Gaza (إديو هب غزة) is a 100% free non-profit educational sanctuary and coworking hub in Gaza City for university students and freelancers—offering continuous solar power, 100 Mbps fiber internet, free desk reservations, and workshops.",
  alternates: {
    canonical: SITE_URL,
    languages: {
      en: SITE_URL,
      ar: `${SITE_URL}/ar`,
      "x-default": SITE_URL,
    },
  },
  keywords: [
    "EduHub",
    "Edu Hub",
    "EduHub Gaza",
    "Gaza Educational Hub",
    "Free Coworking Space Gaza",
    "Gaza Study Sanctuary",
    "Free Study Space Gaza",
    "Student Workspace Gaza",
    "Solar Powered Study Hub Gaza",
    "EduHub Workshops Gaza",
    "EduHub Gaza Instagram",
    "EduHub Gaza LinkedIn",
    "إديو هب",
    "إديو هب غزة",
    "غزة إديو هب",
    "اديو هب",
    "ايديو هب",
    "مساحة عمل مجانية غزة",
    "مساحة عمل مشتركة غزة",
    "مساحة تعليمية غزة",
    "ورش عمل إديو هب",
    "ورش عمل مجانية غزة",
    "حجز مقاعد طلاب غزة",
    "طاقة شمسية وإنترنت غزة",
  ],
  openGraph: {
    title: "EduHub Gaza | إديو هب غزة — Free Coworking, Solar Study Hub & Workshops",
    description:
      "100% free educational hub and coworking sanctuary in Gaza City for students and freelancers—continuous solar power, 100 Mbps fiber internet, and workshops. مساحة عمل ودراسة مجانية للطلاب في غزة.",
    url: SITE_URL,
    siteName: "EduHub Gaza | إديو هب غزة",
    locale: "en_US",
    alternateLocale: ["ar_AR", "ar_PS"],
    type: "website",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "EduHub Gaza | إديو هب غزة — Free Coworking & Solar Study Sanctuary",
      },
      {
        url: "/images/hero-main.jpg",
        width: 1024,
        height: 768,
        alt: "EduHub Gaza main study hall with university students working on laptops",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "EduHub Gaza | إديو هب غزة — Free Coworking & Solar Study Hub",
    description:
      "100% free solar-powered study hub & coworking space with 100 Mbps internet for university students and freelancers in Gaza City.",
    images: ["/opengraph-image"],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": ["EducationalOrganization", "LocalBusiness"],
      "@id": `${SITE_URL}/#organization`,
      name: "EduHub Gaza",
      alternateName: [
        "إديو هب غزة",
        "إديو هب",
        "غزة إديو هب",
        "اديو هب",
        "ايديو هب",
        "EduHub",
        "Edu Hub",
        "Gaza Educational Hub",
      ],
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/images/logo.png`,
        width: 463,
        height: 163,
      },
      image: [
        `${SITE_URL}/images/hero-main.jpg`,
        `${SITE_URL}/images/hero-workspace.jpg`,
        `${SITE_URL}/images/hero-focus.jpg`,
      ],
      description:
        "EduHub Gaza (إديو هب غزة) is a 100% free non-profit educational sanctuary and coworking space in Gaza City providing continuous solar power, 100 Mbps fiber internet, free desk reservations, and community workshops for university students and freelancers.",
      email: "eduhubgaza@gmail.com",
      priceRange: "Free ($0)",
      isAccessibleForFree: true,
      currenciesAccepted: "USD, ILS",
      paymentAccepted: "Free",
      areaServed: {
        "@type": "Place",
        name: "Gaza City, Gaza Strip",
      },
      address: {
        "@type": "PostalAddress",
        streetAddress: "Al-Wehda Street, Sondos Building, 1st Floor (شارع الوحدة، عمارة سندس، طابق 1)",
        addressLocality: "Gaza City",
        addressRegion: "Gaza Strip",
        addressCountry: "PS",
      },
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: "eduhubgaza@gmail.com",
        availableLanguage: ["English", "Arabic"],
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
      amenityFeature: [
        {
          "@type": "LocationFeatureSpecification",
          name: "Continuous Solar & Hybrid Electricity",
          value: true,
        },
        {
          "@type": "LocationFeatureSpecification",
          name: "High-Speed 100 Mbps Fiber Internet",
          value: true,
        },
        {
          "@type": "LocationFeatureSpecification",
          name: "Free Study & Coworking Desks",
          value: true,
        },
        {
          "@type": "LocationFeatureSpecification",
          name: "Dedicated Academic & Technical Workshop Halls",
          value: true,
        },
        {
          "@type": "LocationFeatureSpecification",
          name: "Separate Study Zones",
          value: true,
        },
      ],
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Free Community Services | خدمات إديو هب المجانية",
        itemListElement: [
          {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
            itemOffered: {
              "@type": "Service",
              name: "Student Study Membership (24 Free Hours — 6h/Week)",
              description: "Free desk access, solar electricity, and 100 Mbps internet for university students in Gaza.",
              url: `${SITE_URL}/join`,
            },
          },
          {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
            itemOffered: {
              "@type": "Service",
              name: "Freelancer Coworking Membership (32 Free Hours — 8h/Week)",
              description: "Free high-speed internet and quiet workspace for remote workers and freelancers in Gaza.",
              url: `${SITE_URL}/join`,
            },
          },
          {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
            itemOffered: {
              "@type": "Service",
              name: "1-Day Exception Visitor Pass",
              description: "Free temporary 1-day pass for urgent online exams, interviews, or laptop charging.",
              url: `${SITE_URL}/visit`,
            },
          },
        ],
      },
      sameAs: [
        "https://www.instagram.com/gaza_edhub",
        "https://www.linkedin.com/company/gaza-edu-hub/",
        "https://www.facebook.com/share/1BrEBigQbH/",
        "https://www.zeffy.com/en-US/donation-form/gaza-education-hub",
      ],
      knowsAbout: [
        "Free Coworking Space Gaza",
        "Solar Powered Educational Hub",
        "Remote Work & Freelancing Support",
        "University Study Sanctuary",
        "Technical & Academic Workshops",
        "مساحة عمل مشتركة مجانية غزة",
        "ورش عمل وتدريبات مجانية",
      ],
      potentialAction: [
        {
          "@type": "ReserveAction",
          name: "Book a Free Study Seat or Apply for Membership",
          target: `${SITE_URL}/join`,
        },
        {
          "@type": "DonateAction",
          name: "Donate to Sponsor a Gaza Student Seat via Zeffy",
          target: "https://www.zeffy.com/en-US/donation-form/gaza-education-hub",
        },
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "EduHub Gaza | إديو هب غزة",
      alternateName: ["EduHub", "إديو هب", "إديو هب غزة", "غزة إديو هب"],
      description:
        "Free solar-powered educational sanctuary and coworking space in Gaza City for university students and freelancers.",
      inLanguage: ["en", "ar"],
      publisher: {
        "@id": `${SITE_URL}/#organization`,
      },
      hasPart: [
        {
          "@type": "WebPage",
          "@id": `${SITE_URL}/join#webpage`,
          url: `${SITE_URL}/join`,
          name: "Apply for Membership | طلب عضوية جديدة",
        },
        {
          "@type": "WebPage",
          "@id": `${SITE_URL}/visit#webpage`,
          url: `${SITE_URL}/visit`,
          name: "1-Day Visitor Pass | تصريح زيارة ليوم واحد",
        },
        {
          "@type": "WebPage",
          "@id": `${SITE_URL}/#booking-section`,
          url: `${SITE_URL}/#booking-section`,
          name: "Seat Reservation | حجز المقاعد",
        },
        {
          "@type": "WebPage",
          "@id": `${SITE_URL}/#events`,
          url: `${SITE_URL}/#events`,
          name: "Community Workshops & Events | ورش العمل والفعاليات",
        },
        {
          "@type": "WebPage",
          "@id": `${SITE_URL}/#transparency`,
          url: `${SITE_URL}/#transparency`,
          name: "Transparency & Operations | الشفافية والتكاليف التشغيلية",
        },
        {
          "@type": "WebPage",
          "@id": `${SITE_URL}/#faq`,
          url: `${SITE_URL}/#faq`,
          name: "Frequently Asked Questions | الأسئلة الشائعة",
        },
      ],
    },
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/#webpage`,
      url: SITE_URL,
      name: "EduHub Gaza | إديو هب غزة — Free Coworking, Solar Study Hub & Workshops",
      description:
        "EduHub Gaza empowers university students and freelancers in Gaza with 100% free solar power, 100 Mbps internet, study seats, and training workshops.",
      inLanguage: ["en", "ar"],
      isPartOf: {
        "@id": `${SITE_URL}/#website`,
      },
      about: {
        "@id": `${SITE_URL}/#organization`,
      },
      primaryImageOfPage: {
        "@type": "ImageObject",
        url: `${SITE_URL}/images/hero-main.jpg`,
      },
      breadcrumb: {
        "@id": `${SITE_URL}/#breadcrumb`,
      },
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${SITE_URL}/#breadcrumb`,
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home | الرئيسية",
          item: SITE_URL,
        },
      ],
    },
    {
      "@type": "VideoObject",
      "@id": `${SITE_URL}/#opening-video`,
      name: "Opening Day at EduHub Gaza | اليوم الافتتاحي لمساحة إديو هب غزة",
      description:
        "Highlights from the opening day of EduHub Gaza (إديو هب غزة), showing university students and freelancers studying with continuous solar power and high-speed internet.",
      thumbnailUrl: [`${SITE_URL}/images/hero-main.jpg`],
      contentUrl: `${SITE_URL}/videos/opening-day.mp4`,
      uploadDate: "2026-03-01T09:00:00+02:00",
      inLanguage: "ar",
      publisher: {
        "@id": `${SITE_URL}/#organization`,
      },
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faqpage`,
      inLanguage: "en",
      mainEntity: [
        {
          "@type": "Question",
          name: "Is reserving desks and internet truly free for students?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes, workstations, stable electricity, and satellite internet are 100% free for university students, recent graduates, and freelancers.",
          },
        },
        {
          "@type": "Question",
          name: "How do I reach the center and what are the booking conditions?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "The center is located on Al-Wehda Street, Sondos Building (1st Floor). Booking requires prior reservation via the website to receive an entry code and adhere to reserved time slots.",
          },
        },
        {
          "@type": "Question",
          name: "How can I donate and verify my support reaches the hub?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "You can donate directly through the official 100% fee-free Zeffy platform. All contributions go directly to maintain high-speed 100 Mbps internet subscriptions, backup fuel, and solar panels.",
          },
        },
        {
          "@type": "Question",
          name: "What happens during unexpected power or telecom emergencies?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "The hub operates a dedicated power system with generators to assure continuous 100% uptime for electricity and internet without any interruptions.",
          },
        },
      ],
    },
  ],
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <HomePageClient />
    </>
  );
}
