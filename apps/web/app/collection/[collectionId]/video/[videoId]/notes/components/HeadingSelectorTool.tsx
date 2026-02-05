import { FC, useRef, useState } from "react";
import useClickOutside from "../hooks/useClickOutside";
import { ChainedCommands, Editor } from "@tiptap/react";

interface Props {
  editor: Editor | null;
  chainMethods: (editor: Editor | null, command: (chain: ChainedCommands) => ChainedCommands) => void;
}

const HeadingSelectorTool: FC<Props> = ({ editor, chainMethods }) => {
  const [headingOpen, setHeadingOpen] = useState(false);
  const headingRef = useRef<HTMLDivElement | null>(null);

  useClickOutside(headingRef, () => {
    if (headingOpen) setHeadingOpen(false);
  });

  return (
    <div className="relative" ref={headingRef}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={headingOpen}
        onClick={() => setHeadingOpen((s) => !s)}
        className="flex items-center gap-1 px-1 py-1 hover:bg-[#f2f2f2] rounded-lg text-sm transition"
      >
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-md text-sm">
          {editor?.isActive("heading", { level: 1 })
            ? "H1"
            : editor?.isActive("heading", { level: 2 })
            ? "H2"
            : editor?.isActive("heading", { level: 3 })
            ? "H3"
            : "P"}
        </span>
        <svg
          className="w-4 h-4 text-gray-500"
          viewBox="0 0 20 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden
        >
          <path
            d="M6 8l4 4 4-4"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {headingOpen && (
        <div className="absolute top-full left-0 mt-2 w-[8.5rem] bg-white rounded-xl shadow-lg border border-gray-100 z-40 overflow-hidden">
          <div className="py-2 px-1 ">
            <button
              className="w-full text-left px-3 py-2 flex items-center gap-1 rounded-full hover:bg-gray-50"
              onClick={() => {
                chainMethods(editor, (c) => c.setParagraph());
                setHeadingOpen(false);
              }}
            >
              <span className="inline-block w-6 text-xs ">P</span>
              <span className="text-sm text-gray-500">Paragraph</span>
            </button>
            <button
              className="w-full text-left px-3 py-2 flex items-center gap-1 rounded-full hover:bg-gray-50"
              onClick={() => {
                chainMethods(editor, (c) => c.toggleHeading({ level: 1 }));
                setHeadingOpen(false);
              }}
            >
              <span className="inline-block w-6 text-xs">H1</span>
              <span className="text-sm text-gray-500">Heading 1</span>
            </button>
            <button
              className="w-full text-left px-3 py-2 flex items-center gap-1 rounded-full hover:bg-gray-50"
              onClick={() => {
                chainMethods(editor, (c) => c.toggleHeading({ level: 2 }));
                setHeadingOpen(false);
              }}
            >
              <span className="inline-block w-6 text-xs text-gray-700">H2</span>
              <span className="text-sm text-gray-500">Heading 2</span>
            </button>
            <button
              className="w-full text-left px-3 py-2 flex items-center gap-1 rounded-full hover:bg-gray-50"
              onClick={() => {
                chainMethods(editor, (c) => c.toggleHeading({ level: 3 }));
                setHeadingOpen(false);
              }}
            >
              <span className="inline-block w-6 text-xs text-gray-700">H3</span>
              <span className="text-sm text-gray-500">Heading 3</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default HeadingSelectorTool;