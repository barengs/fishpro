import { useEffect } from "react";
import { OnboardingHeader } from "./components/onboarding/OnboardingHeader";
import { HeroOceanArt } from "./components/onboarding/HeroOceanArt";
import { HeroSection } from "./components/onboarding/HeroSection";
import { FlowSection } from "./components/onboarding/FlowSection";
import { RolesSection } from "./components/onboarding/RolesSection";
import { FaqSection } from "./components/onboarding/FaqSection";
import { OnboardingFooter } from "./components/onboarding/OnboardingFooter";
import "./components/onboarding/heroScene.css";

export function OnboardingPage() {
  useEffect(() => {
    document.title = "FishPro – Pelaporan Tangkapan & PNBP Perikanan";
  }, []);

  return (
    <div className="onboarding-page min-h-screen flex flex-col antialiased overflow-x-hidden selection:bg-[#3b82f6] selection:text-white">
      <HeroOceanArt />
      <OnboardingHeader />
      <main className="flex-1">
        <HeroSection />
        <FlowSection />
        <RolesSection />
        <FaqSection />
      </main>
      <OnboardingFooter />
    </div>
  );
}
