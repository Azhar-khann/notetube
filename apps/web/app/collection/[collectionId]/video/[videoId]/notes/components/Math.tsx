import { FC, useState, useRef, useEffect } from "react";
import { Sigma } from "lucide-react";
import { Editor, useEditorState } from "@tiptap/react";
import ToolButton from "./ToolButton";
import useClickOutside from "../hooks/useClickOutside";

interface Props {
  editor: Editor | null;
}

const MathTool: FC<Props> = ({ editor }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [mathValue, setMathValue] = useState("");
  const [selectedMode, setSelectedMode] = useState<'inline' | 'block'>('inline');
  
  // Math editing state
  const [editingMath, setEditingMath] = useState<{
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    node: any;
    pos: number;
    type: 'inline' | 'block';
  } | null>(null);

  const mathPopoverRef = useRef<HTMLDivElement>(null);

  // Click outside handler
  useClickOutside(mathPopoverRef, () => {
    if (isOpen) {
      setIsOpen(false);
      setEditingMath(null);
      setMathValue("");
    }
  });

  // Listen for math edit events from clicked math formulas
  useEffect(() => {
    const handleEditMath = (event: CustomEvent) => {
      const { node, pos, type } = event.detail;
      setEditingMath({ node, pos, type });
      setMathValue(node.attrs.latex);
      setSelectedMode(type);
      setIsOpen(true);
    };

    document.addEventListener('edit-math', handleEditMath as EventListener);
    return () => document.removeEventListener('edit-math', handleEditMath as EventListener);
  }, []);

  const editorState = useEditorState({
    editor,
    selector: ({ editor }) => {
      if (!editor) return null;
      return {
        isMath: editor.isActive("inlineMath") || editor.isActive("blockMath"),
      };
    },
  });

  const togglePopover = () => {
    if (isOpen) {
      setIsOpen(false);
      setEditingMath(null);
      setMathValue("");
    } else {
      setIsOpen(true);
      if (!editingMath) {
        setMathValue("");
        setSelectedMode('inline');
      }
    }
  };

  const handleMathAction = (type: 'inline' | 'block') => {
    if (!editor) return;
    
    const latex = mathValue.trim() || (type === 'inline' ? "x^2 + y^2 = z^2" : "\\sum_{i=1}^{n} x_i = \\frac{n(n+1)}{2}");
    
    if (editingMath) {
      // If empty -> delete
      if (latex === "") {
        if (editingMath.type === 'inline') {
          editor.chain().setNodeSelection(editingMath.pos).deleteInlineMath().focus().run();
        } else {
          editor.chain().setNodeSelection(editingMath.pos).deleteBlockMath().focus().run();
        }
      } else if (editingMath.type === type) {
        // Same type -> update
        if (editingMath.type === 'inline') {
          editor.chain().setNodeSelection(editingMath.pos).updateInlineMath({ latex }).focus().run();
        } else {
          editor.chain().setNodeSelection(editingMath.pos).updateBlockMath({ latex }).focus().run();
        }
      } else {
        // Different type -> replace node by deleting old and inserting new of requested type
        if (editingMath.type === 'inline' && type === 'block') {
          editor
            .chain()
            .setNodeSelection(editingMath.pos)
            .deleteInlineMath()
            .insertBlockMath({ latex })
            .focus()
            .run();
        } else if (editingMath.type === 'block' && type === 'inline') {
          editor
            .chain()
            .setNodeSelection(editingMath.pos)
            .deleteBlockMath()
            .insertInlineMath({ latex })
            .focus()
            .run();
        }
      }
    } else {
      // Insert new math formula
      if (type === 'inline') {
        editor.chain().focus().insertInlineMath({ latex }).run();
      } else {
        editor.chain().focus().insertBlockMath({ latex }).run();
      }
    }
    
    setMathValue("");
    setEditingMath(null);
    setIsOpen(false);
  };

  const deleteMath = () => {
    if (!editor || !editingMath) return;
    
    if (editingMath.type === 'inline') {
      editor.chain().setNodeSelection(editingMath.pos).deleteInlineMath().focus().run();
    } else {
      editor.chain().setNodeSelection(editingMath.pos).deleteBlockMath().focus().run();
    }
    
    setMathValue("");
    setEditingMath(null);
    setIsOpen(false);
  };

  const cancelEditing = () => {
    // cancel should simply close and discard changes (no deletion)
    setIsOpen(false);
    setEditingMath(null);
    setMathValue("");
  };

  return (
    <div className="relative">
      <ToolButton
        onClick={togglePopover}
        active={!!editorState?.isMath}
      >
        <Sigma size={16} strokeWidth={2.5}/>
      </ToolButton>

      {isOpen && (
        <div 
          ref={mathPopoverRef}
          className="absolute top-full left-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-sm z-10 w-[340px]"
        >
          <div className="px-4 py-3 space-y-3">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">LaTeX</label>
              <textarea
                value={mathValue}
                onChange={(e) => setMathValue(e.target.value)}
                placeholder="Enter LaTeX (multiple lines allowed)"
                className="w-full min-h-[96px] max-h-40 text-sm px-2 py-2 border border-gray-200 rounded resize-y outline-none "
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    cancelEditing();
                  }
                }}
                autoFocus
              />
              <div className="text-xs text-gray-500 mt-1">
                Pick Inline or Block, then Apply.
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedMode('inline')}
                  className={`px-3 py-1 text-sm rounded-full ${selectedMode === 'inline' ? 'bg-gray-100 text-gray-600' : 'bg-transparent text-gray-600 hover:bg-gray-50'}`}
                >
                  Inline
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedMode('block')}
                  className={`px-3 py-1 text-sm rounded-full ${selectedMode === 'block' ? 'bg-gray-100 text-gray-600' : 'bg-transparent text-gray-600 hover:bg-gray-50'}`}
                >
                  Block
                </button>
              </div>

              <div className="flex items-center gap-2">
                {editingMath && (
                  <button
                    type="button"
                    onClick={deleteMath}
                    className="px-3 py-1 text-sm bg-gray-100 text-gray-600 rounded-full hover:bg-red-50 hover:text-red-400"
                    title="Delete formula"
                  >
                    Delete
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleMathAction(selectedMode)}
                  className="px-3 py-1 text-sm button-color hover:bg-orange-600 text-white rounded-full"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MathTool;