import { FC } from "react";
import {Bold,Code2, Italic,List,ListOrdered,Strikethrough,Quote,Underline,AlignLeft,AlignCenter,AlignRight,AlignJustify,} from "lucide-react";
import ToolButton from "./ToolButton";
import Math from "./Math";
import HighlighterTool from "./HighlighterTool";
import LinkTool from "./LinkTool";
import { ChainedCommands, Editor, useEditorState } from "@tiptap/react";
import HeadingSelectorTool from "./HeadingSelectorTool";


const chainMethods = (editor: Editor | null,command: (chain: ChainedCommands) => ChainedCommands) => {
    if (!editor) return;
    command(editor.chain().focus()).run();
};

// Split tools into logical groups

const LIST_TOOLS = [
  {
    key: "bulletList",
    icon: <List size={16} strokeWidth={2.5} />,
    command: (c: ChainedCommands) => c.toggleBulletList(),
  },
  {
    key: "orderedList",
    icon: <ListOrdered size={16} strokeWidth={2.5} />,
    command: (c: ChainedCommands) => c.toggleOrderedList(),
  },
] 

const FORMATTING_TOOLS = [
  {
    key: "bold",
    icon: <Bold size={16} strokeWidth={2.5} />,
    command: (c: ChainedCommands) => c.toggleBold(),
  },
  {
    key: "italic",
    icon: <Italic size={16} strokeWidth={2.5} />,
    command: (c: ChainedCommands) => c.toggleItalic(),
  },
  {
    key: "underline",
    icon: <Underline size={16} strokeWidth={2.5} />,
    command: (c: ChainedCommands) => c.toggleUnderline(),
  },
  {
    key: "strike",
    icon: <Strikethrough size={16} strokeWidth={2.5} />,
    command: (c: ChainedCommands) => c.toggleStrike(),
  },
  {
    key: "blockquote",
    icon: <Quote size={16} strokeWidth={2.5} />,
    command: (c: ChainedCommands) => c.toggleBlockquote(),
  },
]


const ALIGNMENT_TOOLS = [
  {
    key: "alignLeft",
    icon: <AlignLeft size={16} />,
    command: (c: ChainedCommands) => c.setTextAlign('left'),
    alignment: 'left',
  },
  {
    key: "alignCenter",
    icon: <AlignCenter size={16} />,
    command: (c: ChainedCommands) => c.setTextAlign('center'),
    alignment: 'center',
  },
  {
    key: "alignRight",
    icon: <AlignRight size={16} />,
    command: (c: ChainedCommands) => c.setTextAlign('right'),
    alignment: 'right',
  },
  {
    key: "alignJustify",
    icon: <AlignJustify size={16} />,
    command: (c: ChainedCommands) => c.setTextAlign('justify'),
    alignment: 'justify',
  },
] 


interface Props {
  editor: Editor | null;
}

const Tools: FC<Props> = ({ editor }) => {
  useEditorState({editor,selector: ({ editor }) => {
      if (!editor) return null;
      return {isBold: editor.isActive("bold"),isItalic: editor.isActive("italic"),
        isUnderline: editor.isActive("underline"),isStrike: editor.isActive("strike"),
        isInlineCode: editor.isActive("code"),isCodeBlock: editor.isActive("codeBlock"),
        isBlockquote: editor.isActive("blockquote"),isBulletList: editor.isActive("bulletList"),
        isOrderedList: editor.isActive("orderedList"),isHeading1: editor.isActive("heading", { level: 1 }),
        isHeading2: editor.isActive("heading", { level: 2 }),isHeading3: editor.isActive("heading", { level: 3 }),
        textAlign: 
        editor.isActive({ textAlign: 'left' }) ? 'left' :
        editor.isActive({ textAlign: 'center' }) ? 'center' :
        editor.isActive({ textAlign: 'right' }) ? 'right' :
        editor.isActive({ textAlign: 'justify' }) ? 'justify' : 'left',
      };
    },
  });


  return (
    <div className="flex items-center justify-center gap-3 px-2 py-1 bg-transparent">
      {/* heading selector */}
      <HeadingSelectorTool editor={editor} chainMethods={chainMethods} />


      {/* list and blockquote tools */}
      {LIST_TOOLS.map((t) => {
        return (
          <ToolButton
            key={t.key}
            onClick={() => chainMethods(editor, t.command)}
            active={!!editor?.isActive(t.key)}
          >
            {t.icon}
          </ToolButton>
        );
      })}

      <span className="w-0.5 rounded-full h-5 bg-slate-200" />

      {/* text formatting tools */}
      {FORMATTING_TOOLS.map((t) => {
        return (
          <ToolButton
            key={t.key}
            onClick={() => chainMethods(editor, t.command)}
            active={!!editor?.isActive(t.key)}
          >
            {t.icon}
          </ToolButton>
            );
        })}

       <span className="w-0.5 rounded-full h-5 bg-slate-200" />

        {/* code tool */}
        <ToolButton
        key="codeBlock"
        onClick={() => chainMethods(editor, (c: ChainedCommands) => c.toggleCodeBlock())}
        active={!!editor?.isActive("codeBlock")}
        >
        <Code2 size={16} strokeWidth={2.5} />
        </ToolButton>

        {/* Math tool */}
        <Math editor={editor} />

        <span className="w-0.5 rounded-full h-5 bg-slate-200" />

        
        <HighlighterTool editor={editor} />

        <LinkTool editor={editor} />

        <span className="w-0.5 rounded-full h-5 bg-slate-200" />

        {/* alignment tools */}
        {ALIGNMENT_TOOLS.map((t) => {
        return (
            <ToolButton
            key={t.key}
            onClick={() => chainMethods(editor, t.command)}
            active={!!editor?.isActive(t.key)}
            >
            {t.icon}
            </ToolButton>
        );
        })}

    </div>
  );
};

export default Tools;