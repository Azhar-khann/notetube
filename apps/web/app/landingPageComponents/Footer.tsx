
import { COLORS } from "./constants";
import { REPO_URL } from "@/lib/demo";

export function Footer() {
  return (
    <footer className="py-10 border-t border-stone-200">
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center">
            <span className="text-lg font-semibold text-stone-800">Note</span>
            <span className="text-lg font-semibold" style={{ color: COLORS.button }}>tube.</span>
          </div>
          <div className="flex items-center gap-6">
            {["Features", "How it works"].map((link) => (
              <a key={link} href={`#${link.toLowerCase().replace(/\s/g, "-")}`} className="text-sm text-stone-500 hover:text-stone-900 transition-colors">{link}</a>
            ))}
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="text-sm text-stone-500 hover:text-stone-900 transition-colors">GitHub</a>
          </div>
          <p className="text-sm text-stone-400">Notetube · MIT License</p>
        </div>
      </div>
    </footer>
  );
}
