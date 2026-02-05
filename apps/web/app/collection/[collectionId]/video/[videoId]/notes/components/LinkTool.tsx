import { FC, useState, useRef } from "react";
import { Link, ArrowLeft, Trash2 } from "lucide-react";
import { Editor, useEditorState } from "@tiptap/react";
import ToolButton from "./ToolButton";
import useClickOutside from "../hooks/useClickOutside";

interface Props {
  editor: Editor | null;
}

const LinkTool: FC<Props> = ({ editor }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [linkValue, setLinkValue] = useState("");
  const popoverRef = useRef<HTMLDivElement>(null);

  const editorState = useEditorState({
    editor,
    selector: ({ editor }) => {
      if (!editor) return null;
      return {
        isLink: editor.isActive("link"),
      };
    },
  });

  useClickOutside(popoverRef, () => {
    if (isOpen) {
      setIsOpen(false);
    }
  });

  const togglePopover = () => {
    if (isOpen) {
      setIsOpen(false);
    } else {
      setIsOpen(true);
      // Prefill with existing link when opening
      const existing = editor?.getAttributes?.("link")?.href ?? "";
      setLinkValue(existing);
    }
  };

  const applyLink = () => {
    if (!editor) return;

    // If input cleared -> remove link from current selection
    if (!linkValue) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      setIsOpen(false);
      return;
    }

    // If there's a selection -> apply link to selection
    const selectionEmpty = editor.state.selection.empty;
    if (!selectionEmpty) {
      editor.chain().focus().extendMarkRange("link").setLink({ href: linkValue }).run();
      setIsOpen(false);
      return;
    }

    // No selection -> insert the link text and make it a link
    editor
      .chain()
      .focus()
      .insertContent(`<a href="${linkValue}" target="_blank" rel="noopener noreferrer">${linkValue}</a>`)
      .run();

    setIsOpen(false);
  };

  const removeLinkAndClose = () => {
    if (editor) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    }
    setLinkValue("");
  };

  return (
    <div className="relative">
      <ToolButton
        onClick={togglePopover}
        active={!!editorState?.isLink}
      >
        <Link size={16} strokeWidth={2.5} />
      </ToolButton>

      {isOpen && (
        <div 
          ref={popoverRef}
          className="absolute top-full left-0 mt-1 p-0 bg-white border border-gray-200 rounded-full shadow-sm z-10 w-auto"
        >
          <div className="flex items-center gap-2 px-3 py-1">
            <input
              value={linkValue}
              onChange={(e) => setLinkValue(e.target.value)}
              placeholder="https://example.com"
              className="min-w-[220px] max-w-xs text-sm px-2 py-1 outline-none"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  applyLink();
                }
              }}
              autoFocus
            />

            <div className="h-6 border-l border-gray-200 mx-1" />

            {/* apply link */}
            <button
              type="button"
              onClick={applyLink}
              title="Apply link"
              disabled={!linkValue}
              className="p-1 rounded-md hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ArrowLeft size={16} />
            </button>

            {/* remove link */}
            <button
              type="button"
              onClick={removeLinkAndClose}
              title="Remove link"
              disabled={!linkValue}
              className="p-1 rounded-md hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LinkTool;