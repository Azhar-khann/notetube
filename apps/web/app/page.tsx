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
import JsonLd from "./components/JsonLd";

// Main
export default function LandingPage() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://notetube.com";

  const webApplicationSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Notetube",
    url: baseUrl,
    description: "A self-paced YouTube education platform for solo learners. Summarize any YouTube video with AI — get breakdowns, quizzes, timestamped notes, and personalized learning paths.",
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
      description: "Free tier with 1 video. Pro plan at $14/month for unlimited access.",
    },
    featureList: [
      "AI-powered YouTube video summarizer",
      "Interactive quizzes generated from video content",
      "Timestamped note-taking",
      "Video collection organization",
      "Self-paced learning paths",
      "Progress tracking for solo learners",
    ],
  };

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Notetube",
    url: baseUrl,
    description: "Notetube is a self-paced YouTube education platform that transforms YouTube into a structured learning tool for solo learners.",
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "Can I use Notetube as a YouTube video summarizer?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes. Notetube is an AI-powered YouTube summarizer that breaks down any YouTube video into topics, subtopics, and key concepts — giving you a structured summary you can review, expand, and learn from.",
        },
      },
      {
        "@type": "Question",
        name: "Is Notetube good for self-paced learning?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Notetube is built for self-paced learners. You organize YouTube videos into your own collections, learn at your own speed, track your progress, and use AI tools like quizzes and notes to retain what you watch.",
        },
      },
      {
        "@type": "Question",
        name: "What YouTube education features does Notetube offer?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Notetube offers AI video breakdowns, interactive quizzes, timestamped notes, AI learning paths, complementary readings, progress tracking, streaks, and an AI assistant you can ask questions about any YouTube video.",
        },
      },
      {
        "@type": "Question",
        name: "Is Notetube suitable for solo learners?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Absolutely. Notetube is designed for solo learners who want to get more out of YouTube education — turning passive watching into active self-learning with structure, accountability, and AI-powered tools.",
        },
      },
    ],
  };

  return (
    <main className="min-h-screen" style={{ backgroundColor: COLORS.bg }}>
      <JsonLd data={webApplicationSchema} />
      <JsonLd data={organizationSchema} />
      <JsonLd data={faqSchema} />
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
