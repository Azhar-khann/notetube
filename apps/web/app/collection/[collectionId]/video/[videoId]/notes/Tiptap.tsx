'use client'

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Highlight from '@tiptap/extension-highlight';
import {Placeholder} from '@tiptap/extensions';
import Link from '@tiptap/extension-link';
import Mathematics from '@tiptap/extension-mathematics';
import Tools from "./components/Tools";
import SaveIndicator from "./components/saveIndicator";
import { useAutoSave } from './hooks/useAutoSave';
import './style.css';

import 'katex/dist/katex.min.css';
import { DEMO_MODE, DEMO_TOOLTIPS } from '@/lib/demo';

interface TiptapProps {
  videoId: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initialContent?: any;
}

const Tiptap = ({ videoId, initialContent }: TiptapProps) => {
  console.log("Initial Content:", initialContent);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: 'Write your notes here...',
      }),
      Underline,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Highlight.configure({
        multicolor: true,
        HTMLAttributes: {
          class: 'rounded-md px-1 py-0.5',
        },
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-[#6229FF] no-underline cursor-pointer ',
        },
        autolink: false,
      }),
      Mathematics.configure({
        inlineOptions: {
          onClick: (node, pos) => {
            const event = new CustomEvent('edit-math', {
              detail: { node, pos, type: 'inline' }
            });
            document.dispatchEvent(event);
          },
        },
        blockOptions: {
          onClick: (node, pos) => {
            const event = new CustomEvent('edit-math', {
              detail: { node, pos, type: 'block' }
            });
            document.dispatchEvent(event);
          },
        },
        katexOptions: {
          throwOnError: false,
          displayMode: false,
          macros: {
            '\\R': '\\mathbb{R}',
            '\\N': '\\mathbb{N}',
            '\\Z': '\\mathbb{Z}',
            '\\Q': '\\mathbb{Q}',
          },
        },
      }),
    ],
    editorProps: {
      attributes: {
        class:
          "prose prose-sm sm:prose-base xl:prose-base text-gray-600 font-normal outline-none",
      },
    },
    content: initialContent || null,
    editable: !DEMO_MODE, // the read-only demo shows the notes but doesn't edit them
    immediatelyRender: false,
  });

  // Use auto-save hook
  const { saveStatus, lastSavedAt, handleRetry } = useAutoSave({
    editor,
    videoId,
  });

  return (
    <div className="flex flex-col space-y-4">
      <div className="sticky top-0 z-50 bg-[#fcfbf7] w-full sm:w-[95%] lg:w-[55%] mx-auto overflow-x-auto md:overflow-x-visible">
        <div className="flex flex-col gap-3 min-w-max md:min-w-0" title={DEMO_MODE ? DEMO_TOOLTIPS.readOnly : undefined}>
          <fieldset disabled={DEMO_MODE} className="contents">
            <Tools editor={editor} />
          </fieldset>
        </div>
      </div>
      <div className="flex-1 w-full mx-auto">
        <EditorContent 
          editor={editor} 
          className="h-full w-[95%] sm:w-[800px] 2xl:w-[55%] mx-auto p-4" 

        />
      </div>

      {/* Save Indicator - Fixed to bottom right */}
      <div className="fixed bottom-6 right-4 z-40">
        <SaveIndicator 
          status={saveStatus} 
          lastSavedAt={lastSavedAt}
          onRetry={handleRetry}
        />
      </div>
    </div>
  );
};

export default Tiptap;