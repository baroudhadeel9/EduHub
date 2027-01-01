"use client";

import React, { useState, useCallback, useEffect } from "react";
import dynamic from "next/dynamic";
import TopAnnouncementBar from "@/components/TopAnnouncementBar";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import { useLanguage } from "@/context/LanguageContext";
import {
  CmsLandingPayload,
  CmsSectionKey,
  DEFAULT_MAIN_SECTION_ORDER,
} from "@/services/cms";

const OperationsDashboard = dynamic(() => import("@/components/OperationsDashboard"));
const PillarsSection = dynamic(() => import("@/components/PillarsSection"));
const TransparencyWall = dynamic(() => import("@/components/TransparencyWall"));
const BookingSection = dynamic(() => import("@/components/BookingSection"));
const EventsSection = dynamic(() => import("@/components/EventsSection"));
const FeaturedAchievementsSection = dynamic(() => import("@/components/FeaturedAchievementsSection"));
const StoriesSection = dynamic(() => import("@/components/StoriesSection"));
const FaqSection = dynamic(() => import("@/components/FaqSection"));
const CtaBanner = dynamic(() => import("@/components/CtaBanner"));
const Footer = dynamic(() => import("@/components/Footer"));
const DonationModal = dynamic(() => import("@/components/DonationModal"), { ssr: false });

interface HomePageClientProps {
  previewCmsPayload?: CmsLandingPayload | null;
}

export default function HomePageClient({ previewCmsPayload }: HomePageClientProps = {}) {
  const { cmsPayload, setPreviewCmsPayload } = useLanguage();
  const [isDonationOpen, setIsDonationOpen] = useState(false);
  const [donationAmount, setDonationAmount] = useState<number | undefined>(undefined);

  useEffect(() => {
    if (previewCmsPayload) {
      setPreviewCmsPayload(previewCmsPayload);
      return () => setPreviewCmsPayload(null);
    }
  }, [previewCmsPayload, setPreviewCmsPayload]);

  const activeCms = previewCmsPayload ?? cmsPayload;
  const visibility = activeCms?.visibility ?? {};
  const orderedMainKeys = (activeCms?.order?.length
    ? activeCms.order.filter((k) => DEFAULT_MAIN_SECTION_ORDER.includes(k))
    : DEFAULT_MAIN_SECTION_ORDER) as CmsSectionKey[];

  const handleOpenDonation = useCallback((amount?: number) => {
    setDonationAmount(amount);
    setIsDonationOpen(true);
  }, []);

  const handleScrollToBooking = useCallback(() => {
    const el = document.getElementById("booking-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const renderSection = (key: CmsSectionKey) => {
    if (visibility[key] === false) return null;
    switch (key) {
      case "hero":
        return (
          <HeroSection
            key="hero"
            onOpenBooking={handleScrollToBooking}
            onOpenDonation={handleOpenDonation}
          />
        );
      case "dashboard":
        return <OperationsDashboard key="dashboard" />;
      case "pillars":
        return <PillarsSection key="pillars" />;
      case "transparency":
        return <TransparencyWall key="transparency" onOpenDonation={handleOpenDonation} />;
      case "booking":
        return <BookingSection key="booking" />;
      case "events":
        return (
          <React.Fragment key="events">
            <EventsSection />
            <FeaturedAchievementsSection />
          </React.Fragment>
        );
      case "stories":
        return <StoriesSection key="stories" />;
      case "faq":
        return <FaqSection key="faq" />;
      case "cta":
        return (
          <CtaBanner
            key="cta"
            onOpenBooking={handleScrollToBooking}
            onOpenDonation={handleOpenDonation}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg text-slate-800 selection:bg-emerald-500 selection:text-white">
      {/* Top Dynamic Announcement Ribbon (Admin controlled) */}
      <TopAnnouncementBar />

      {/* Navigation Bar with Prominent EN/AR Switcher & Header Status Pill */}
      {visibility.navbar !== false && (
        <Navbar
          onOpenBooking={handleScrollToBooking}
          onOpenDonation={handleOpenDonation}
        />
      )}

      {/* Main Landing Page Content (Dynamic Order & Visibility from CMS) */}
      <main className="flex-1">
        {orderedMainKeys.map((sectionKey) => renderSection(sectionKey))}
      </main>

      {/* Comprehensive Accessible Footer */}
      {visibility.footer !== false && <Footer onOpenDonation={handleOpenDonation} />}

      {/* High-Converting Interactive Donation Modal (Lazy loaded only when opened) */}
      {isDonationOpen && (
        <DonationModal
          isOpen={isDonationOpen}
          onClose={() => setIsDonationOpen(false)}
          initialAmount={donationAmount}
        />
      )}
    </div>
  );
}
