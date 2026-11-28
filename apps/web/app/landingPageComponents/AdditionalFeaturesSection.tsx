
import { Route, Target, BookMarked, Award } from "lucide-react";
import { COLORS } from "./constants";
import { AnimatedSection } from "./AnimatedSection";

export function AdditionalFeaturesSection() {
  const features = [
    {
      icon: Route,
      title: "AI Learning Paths",
      description: "Tell AI what you want to learn. It curates YouTube videos into a structured curriculum.",
    },
    {
      icon: Target,
      title: "Goals & Milestones",
      description: "Set learning objectives, track milestones, and visualize your progress over time.",
    },
    {
      icon: BookMarked,
      title: "Complementary Readings",
      description: "AI suggests articles and resources to deepen your understanding of each topic.",
    },
    {
      icon: Award,
      title: "Streaks & Progress",
      description: "Build learning habits with daily streaks and detailed progress analytics.",
    },
  ];

  return (
    <AnimatedSection className="py-20">
      <div className="max-w-4xl mx-auto px-6">
        <div className="text-center mb-12">
          <p className="text-sm font-medium mb-3" style={{ color: COLORS.button }}>There&apos;s even more</p>
          <h2 className="text-3xl font-serif text-stone-900 mb-4">And much more to explore</h2>
          <p className="text-stone-600 max-w-2xl mx-auto">
            Notetube is packed with features designed to transform passive watching into active learning. 
            Here&apos;s what else you&apos;ll discover.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {features.map((feature, i) => (
            <div 
              key={i} 
              className="rounded-xl border border-stone-200 p-6 hover:border-stone-300 transition-colors"
            >
              <div 
                className="w-10 h-10 rounded-lg flex items-center justify-center mb-4" 
                style={{ backgroundColor: `${COLORS.button}15` }}
              >
                <feature.icon className="w-5 h-5" style={{ color: COLORS.button }} />
              </div>
              <h3 className="font-semibold text-stone-900 mb-2">{feature.title}</h3>
              <p className="text-sm text-stone-600 leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </AnimatedSection>
  );
}
