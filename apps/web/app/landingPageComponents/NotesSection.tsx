
import { Timer, Check, Bold, Italic, Heading, List, Link, Image as ImageIcon, PenLine } from "lucide-react";
import { COLORS } from "./constants";
import { AnimatedSection } from "./AnimatedSection";

export function NotesSection() {
  return (
    <AnimatedSection className="py-20">
      <div className="max-w-6xl mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-12 items-start">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" >
                <PenLine className="w-4 h-4" style={{ color: COLORS.button }} />
              </div>
              <span className="text-sm font-medium" style={{ color: COLORS.button }}>Stay Connected to Content</span>
            </div>
            <h2 className="text-3xl font-serif text-stone-900 mb-4">Smart Note-Taking System</h2>
            <p className="text-stone-600 mb-6">
              Take quick timestamped annotations or comprehensive notes with a rich text editor. 
              Every timestamped note automatically links to the exact moment in the video, making your notes 
              a navigable index of the entire lesson.
            </p>
            <ul className="space-y-3 mb-8">
              {[
                "Quick timestamped annotations for fast note-taking",
                "Rich text editor with full formatting support",
                "Timestamped notes auto-link to exact video moments",
                "Click any timestamp to jump back instantly",
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-stone-600">
                  <Check className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: COLORS.button }} />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4">
            {/* Quick Timestamped Notes - Now on Top */}
            <div className="rounded-2xl border border-stone-200 p-5">
              <div className="flex items-center gap-2 mb-4">
                <Timer className="w-5 h-5" style={{ color: COLORS.button }} />
                <h3 className="font-semibold text-stone-900">Timestamped Notes</h3>
              </div>

              <div className="space-y-3 mb-4">
                {[
                  { time: "03:20", note: "50/30/20 rule: 50% needs, 30% wants, 20% savings. Simple but effective budgeting framework.", color: "#fef3c7" },
                  { time: "08:45", note: "Emergency fund = 3-6 months of expenses. Keep it in a high-yield savings account for easy access.", color: "#dbeafe" },
                  { time: "15:30", note: "Pay yourself first! Automate savings so money goes to savings before you can spend it.", color: "#dcfce7" },
                  { time: "22:10", note: "Credit utilization under 30% is ideal. Pay off balance in full each month to avoid interest.", color: "#fce7f3" },
                ].map((item, i) => (
                  <div key={i} className="flex gap-3 group cursor-pointer">
                    <button className="text-xs font-mono px-2 py-1 rounded shrink-0" >
                      {item.time}
                    </button> 
                    <div className="flex-1 p-3 rounded-lg text-sm text-stone-700 bg-[#f0eee7]">
                      {item.note}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Rich Text Editor View */}
            <div className="rounded-xl border border-stone-200 overflow-hidden ">
              <div className="flex items-center justify-between px-4 py-3 border-b border-stone-200 ">
                <div className="flex items-center gap-2">
                  <PenLine className="w-4 h-4 text-stone-600" />
                  <h3 className="font-semibold text-stone-900 text-sm">Detailed Notes</h3>
                </div>
                
              </div>

              <div className="p-4">
                {/* Toolbar */}
                <div className="flex items-center gap-1 mb-3 pb-3 border-b border-stone-200">
                  <button className="p-1.5 hover:bg-stone-100 rounded text-stone-600">
                    <Bold className="w-4 h-4" />
                  </button>
                  <button className="p-1.5 hover:bg-stone-100 rounded text-stone-600">
                    <Italic className="w-4 h-4" />
                  </button>
                  <button className="p-1.5 hover:bg-stone-100 rounded text-stone-600">
                    <Heading className="w-4 h-4" />
                  </button>
                  <div className="w-px h-4 bg-stone-300 mx-1" />
                  <button className="p-1.5 hover:bg-stone-100 rounded text-stone-600">
                    <List className="w-4 h-4" />
                  </button>
                  <button className="p-1.5 hover:bg-stone-100 rounded text-stone-600">
                    <Link className="w-4 h-4" />
                  </button>
                  <button className="p-1.5 hover:bg-stone-100 rounded text-stone-600">
                    <ImageIcon className="w-4 h-4" />
                  </button>
                  <div className="flex-1" />
                  <div className="flex items-center gap-2 text-xs text-stone-500">
                    <Timer className="w-3 h-3" />
                    <span className="font-mono">15:30</span>
                  </div>
                </div>

                {/* Editor Content */}
                <div className="space-y-3 text-sm text-stone-700">
                  <h4 className="font-semibold text-base text-stone-900">Building Your Emergency Fund</h4>
                  <p className="leading-relaxed">
                    An emergency fund is your financial safety net for unexpected expenses like medical bills, 
                    car repairs, or job loss. The general rule is to save <span className="font-mono bg-stone-100 px-1 rounded">3-6 months</span> of 
                    essential living expenses.
                  </p>
                  <div className="  rounded-lg p-3 font-mono text-center">
                    Monthly Expenses × 3 to 6 = Emergency Fund Goal
                  </div>
                  <p className="leading-relaxed">
                    <strong>Key points to remember:</strong>
                  </p>
                  <ul className="space-y-1.5 ml-4">
                    <li className="flex items-start gap-2">
                      <span className="text-stone-400">•</span>
                      <span>Start small - even $500 can cover many minor emergencies</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-stone-400">•</span>
                      <span>Keep it accessible but separate from your checking account</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AnimatedSection>
  );
}
