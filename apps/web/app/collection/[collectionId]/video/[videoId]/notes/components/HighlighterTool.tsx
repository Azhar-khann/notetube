import { FC, useState, useRef } from "react";
import { Highlighter, BanIcon } from "lucide-react";
import { Editor, useEditorState } from "@tiptap/react";
import ToolButton from "./ToolButton";
import useClickOutside from "../hooks/useClickOutside";

const HIGHLIGHT_COLORS = [
  { color: '#e0f2fe', name: 'Blue' },
  { color: '#ffe4e6', name: 'Red' },
  { color: '#f3e8ff', name: 'Purple' },
  { color: '#dcfce7', name: 'Green' },
  { color: '#fef9c3', name: 'Yellow' },
];

interface Props {
  editor: Editor | null;
}

const HighlighterTool: FC<Props> = ({ editor }) => {
  const [isOpen, setIsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  const editorState = useEditorState({
    editor,
    selector: ({ editor }) => {
      if (!editor) return null;
      return {
        isHighlight: editor.isActive("highlight"),
      };
    },
  });

  useClickOutside(popoverRef, () => {
    if (isOpen) {
      setIsOpen(false);
    }
  });

  const handleHighlight = (color?: string) => {
    if (color) {
      editor?.chain().focus().toggleHighlight({ color }).run();
    } else {
      editor?.chain().focus().toggleHighlight().run();
    }
    setIsOpen(false);
  };

  return (
    <div className="relative">
      <ToolButton
        onClick={() => setIsOpen(!isOpen)}
        active={!!editorState?.isHighlight}
      >
        <Highlighter size={16} strokeWidth={2.5} />
      </ToolButton>

      {isOpen && (
        <div 
          ref={popoverRef}
          className="absolute top-full left-0 mt-1 p-2 bg-white border border-gray-200 rounded-full shadow-sm z-10"
        >
          <div className="flex w-full gap-3 items-center">
            {HIGHLIGHT_COLORS.map((color) => (
              <button
                key={color.color}
                onClick={() => handleHighlight(color.color)}
                className="w-5 h-5 rounded-full hover:scale-125 transition-transform"
                style={{ backgroundColor: color.color }}
                title={color.name}
              />
            ))}
            <span className="text-gray-200 h-full">|</span>
            <button
              onClick={() => handleHighlight()}
              className="w-5 h-5 rounded-full hover:scale-125 transition-transform"
              title="Remove highlight"
              style={{ background: "none" }}
            >
              <BanIcon size={17} className="text-gray-400" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default HighlighterTool;