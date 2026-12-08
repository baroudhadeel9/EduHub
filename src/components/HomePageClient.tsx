"use client";

import React, { useState, useCallback } from "react";
import dynamic from "next/dynamic";
import TopAnnouncementBar from "@/components/TopAnnouncementBar";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";

const OperationsDashboard = dynamic(() => import("@/components/OperationsDashboard"));
const PillarsSection = dynamic(() => import("@/components/PillarsSection"));
const TransparencyWall = dynamic(() => import("@/components/TransparencyWall"));
const BookingSection = dynamic(() => import("@/components/BookingSection"));
const EventsSection = dynamic(() => import("@/components/EventsSection"));
const StoriesSection = dynamic(() => import("@/components/StoriesSection"));
const FaqSection = dynamic(() => import("@/components/FaqSection"));
const CtaBanner = dynamic(() => import("@/components/CtaBanner"));
const Footer = dynamic(() => import("@/components/Footer"));
const DonationModal = dynamic(() => import("@/components/DonationModal"), { ssr: false });

export default function HomePageClient() {
  const [isDonationOpen, setIsDonationOpen] = useState(false);
  const [donationAmount, setDonationAmount] = useState<number | undefined>(undefined);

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

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg text-slate-800 selection:bg-emerald-500 selection:text-white">
      {/* Top Dynamic Announcement Ribbon (Admin controlled) */}
      <TopAnnouncementBar />

      {/* Navigation Bar with Prominent EN/AR Switcher & Header Status Pill */}
      <Navbar
        onOpenBooking={handleScrollToBooking}
        onOpenDonation={handleOpenDonation}
      />

      {/* Main Landing Page Content */}
      <main className="flex-1">
        {/* 1. Hero Section (2 Clean CTAs, No Clutter, Photography Slot) */}
        <HeroSection
          onOpenBooking={handleScrollToBooking}
          onOpenDonation={handleOpenDonation}
        />

        {/* 2. Unified Operations & Verified Field Impact Dashboard */}
        <OperationsDashboard />

        {/* 3. Community Service Pillars */}
        <PillarsSection />

        {/* 4. Single Unified Transparency & Donation Section */}
        <TransparencyWall onOpenDonation={handleOpenDonation} />

        {/* 5. Instant Seat Reservation */}
        <BookingSection />

        {/* 6. Current Events & Bootcamps */}
        <EventsSection />

        {/* 7. Stories of Resilience */}
        <StoriesSection />

        {/* 8. Frequently Asked Questions */}
        <FaqSection />

        {/* 9. Final Pre-Footer Call to Action Strip */}
        <CtaBanner
          onOpenBooking={handleScrollToBooking}
          onOpenDonation={handleOpenDonation}
        />
      </main>

      {/* 10. Comprehensive Accessible Footer */}
      <Footer onOpenDonation={handleOpenDonation} />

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
