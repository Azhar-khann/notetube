

import { Clock, FolderOpen, TrendingUp } from "lucide-react";
import { COLORS } from "./constants";
import { AnimatedSection } from "./AnimatedSection";

export function ProblemSection() {
  return (
    <AnimatedSection className="py-20">
      <div className="max-w-6xl mx-auto px-6">
        <div className="max-w-2xl mx-auto text-center mb-14">
          <h2 className="text-3xl lg:text-4xl font-serif text-stone-900 mb-5">
            YouTube is an ocean of knowledge.
            <br />
            <span className="text-stone-400">But you&apos;re just floating.</span>
          </h2>
          <p className="text-lg text-stone-600 leading-relaxed">
            You watch videos. You feel productive. But a week later? You can&apos;t
            remember what you learned. No structure. No tracking. No real progress.
            Just endless passive consumption disguised as learning.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            { icon: Clock, title: "Hours Wasted", description: "Rewatching videos because you forgot the key concepts. Time lost that could be spent actually learning." },
            { icon: FolderOpen, title: "No Organization", description: "Educational content scattered across playlists, history, and bookmarks. Finding what you need is a nightmare." },
            { icon: TrendingUp, title: "No Progress Tracking", description: "You have no idea how far you've come or what's left to learn. Every session feels like starting over." },
          ].map((problem, i) => (
            <div key={i} className="rounded-2xl p-6 border border-gray-300/50 ">
              <div className="w-10 h-10 rounded-lg  flex items-center justify-center mb-4">
                <problem.icon className="w-5 h-5 text-red-600" />
              </div>
              <h3 className="font-semibold text-stone-900 mb-2">{problem.title}</h3>
              <p className="text-sm text-stone-600 leading-relaxed">{problem.description}</p>
            </div>
          ))}
        </div>

        <div className="mt-14 text-center">
          <p className="text-lg text-stone-600 mb-2">There&apos;s a better way.</p>
          <p className="text-2xl font-serif text-stone-900">
            What if YouTube could be your <span className="italic" style={{ color: COLORS.button }}>actual</span> learning platform?
          </p>
        </div>
      </div>
    </AnimatedSection>
  );
}
