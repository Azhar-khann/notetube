import { COLORS } from "./landingPageComponents/constants";
import {Navigation} from "./landingPageComponents/Navigation";
import {HeroSection} from "./landingPageComponents/HeroSection";
import  {ProblemSection} from "./landingPageComponents/ProblemSection";
import {CollectionsSection} from "./landingPageComponents/CollectionsSection";
import {LearningToolsSection} from "./landingPageComponents/LearningToolsSection";
import {BreakdownSection} from "./landingPageComponents/BreakdownSection";
import {QuizSection} from "./landingPageComponents/QuizSection";
import {NotesSection} from "./landingPageComponents/NotesSection";
import {AdditionalFeaturesSection} from "./landingPageComponents/AdditionalFeaturesSection";
import {HowItWorksSection} from "./landingPageComponents/HowItWorksSection";
import {PricingSection} from "./landingPageComponents/PricingSection";
import {CTASection} from "./landingPageComponents/CTASection";
import {Footer }from "./landingPageComponents/Footer";

// Main
export default function LandingPage() {
  return (
    <main className="min-h-screen" style={{ backgroundColor: COLORS.bg }}>
      <Navigation />
      <HeroSection />
      <ProblemSection />
      <CollectionsSection />
      <LearningToolsSection />
      <BreakdownSection />
      <QuizSection />
      <NotesSection />
      <AdditionalFeaturesSection />
      <HowItWorksSection />
      <PricingSection />
      <CTASection />
      <Footer />
    </main>
  );
}