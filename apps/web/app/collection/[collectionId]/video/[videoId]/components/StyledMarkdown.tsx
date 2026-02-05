import { cn } from "@/lib/utils";
import Markdown from "react-markdown";
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';
import rehypeRaw from 'rehype-raw';
import 'katex/dist/katex.min.css';
import type { Components } from 'react-markdown';
import { useState } from 'react';

interface StyledMarkdownProps {
  content: string;
  className?: string;
}

export default function StyledMarkdown({ content, className }: StyledMarkdownProps) {
  
  const baseStyles = `
    prose prose-slate max-w-full my-0
    /* Headings */
    [&>h1]:text-2xl [&>h1]:font-medium [&>h1]:mb-4 [&>h1]:text-gray-600 [&>h1]:font-serif
    [&>h2]:text-xl [&>h2]:font-medium [&>h2]:text-gray-600 [&>h2]:mt-4 [&>h2]:mb-2 [&>h2]:font-serif
    [&>h3]:text-lg [&>h3]:font-medium [&>h3]:text-gray-600 [&>h3]:mt-3 [&>h3]:mb-2 [&>h3]:font-serif
    [&>h4]:text-[1rem] [&>h4]:font-semibold [&>h4]:text-gray-600 [&>h4]:mt-3 [&>h4]:mb-2 

    /* Paragraphs */
    [&>p]:text-[0.95rem] [&>p]:leading-relaxed [&>p]:mb-2 [&>p]:text-gray-700 

    [&_pre]:bg-transparent w-full [&_pre]:pt-0

    /* Lists */
    [&>ul]:list-disc [&>ul]:text-gray-700 [&>ul]:leading-relaxed [&>ul]:pl-6 [&>ul]:mb-3 [&>ul]:text-[0.95rem]
    [&>ol]:list-decimal [&>ol]:text-gray-700 [&>ol]:leading-relaxed [&>ol]:pl-6 [&>ol]:mb-3 [&>ol]:text-[0.95rem]
    [&>ul>li]:mb-1 [&>ol>li]:mb-1
    [&_ul>li]:marker:text-stone-300 [&_ul>li]:marker:!text-stone-300
    [&_ol>li]:marker:text-gray-700 [&_ol>li]:marker:!text-gray-700

    /* Blockquotes */
    [&>blockquote]:border-l-4 [&>blockquote]:border-blue-500 [&>blockquote]:pl-4
    [&>blockquote]:py-2 [&>blockquote]:my-4 [&>blockquote]:bg-blue-50
    [&>blockquote]:rounded-r-xl [&>blockquote]:text-gray-700 [&>blockquote]:shadow-sm [&>blockquote]:text-[0.95rem]

    /* Inline text styling */
    [&_strong]:font-semibold [&_strong]:text-gray-700
    [&_em]:text-gray-800 [&_em]:italic

    /* Tables */
    [&_table]:w-full [&_table]:my-4 [&_table]:border-collapse 
    [&_table]:rounded-2xl [&_table]:overflow-hidden
    [&_th]:bg-[#f0efea] [&_th]:font-medium [&_th]:text-gray-700 [&_th]:p-3 [&_th]:border [&_th]:border-gray-200 [&_th]:text-left [&_th]:text-[0.95rem]
    [&_td]:p-3  [&_td]:border [&_td]:border-gray-200 [&_td]:text-[0.95rem]
    [&_tr:hover]:bg-stone-100

    /* Math blocks */
    [&_.katex-display]:mb-4 text-[0.95rem]

    /* Images */
    [&_img]:max-w-full [&_img]:rounded-lg [&_img]:my-4 [&_img]:shadow-md
  `;

  const CodeBlock = ({ language, children }: { language: string; children: string }) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
      await navigator.clipboard.writeText(children);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };

    return (
      <div className="my-4 rounded-2xl border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2">
          <span className="text-xs font-medium text-gray-600 tracking-wide">
            {language || 'plaintext'}
          </span>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded transition-colors"
          >
            {copied ? (
              <>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>Copied!</span>
              </>
            ) : (
              <>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                <span>Copy</span>
              </>
            )}
          </button>
        </div>

        {/* Code Content */}
        <div className="overflow-x-auto">
          <SyntaxHighlighter
            style={oneLight}
            language={language || 'plaintext'}
            PreTag="div"
            showLineNumbers={true}
            className="!m-0 !bg-transparen"
            customStyle={{
              padding: '1rem',
              margin: 0,
              background: 'transparent',
              backgroundColor: 'transparent',
              lineHeight: '1.6',
            }}
            codeTagProps={{
              style: {
                fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
                background: 'transparent',
                fontSize: '14px',
              }
            }}
            lineNumberStyle={{
              fontStyle: 'normal',
            }}
          >
            {children}
          </SyntaxHighlighter>
        </div>
      </div>
    );
  };

  const components: Partial<Components> = {
    code: function CodeComponent({ className, children, ...props }: React.HTMLProps<HTMLElement>) {
      const match = /language-(\w+)/.exec(className || '');
      const language = match ? match[1] : '';
      const isInline = !match;
      
      if (isInline) {
        return (
          <code 
            className="bg-zinc-100/55 text-gray-700 px-1.5 py-0.5 rounded text-[0.875em] font-mono border border-gray-200" 
            {...props}
          >
            {children}
          </code>
        );
      }
      
      return (
        <CodeBlock language={language}>
          {String(children).replace(/\n$/, '')}
        </CodeBlock>
      );
    },
    
    table: ({ children, ...props }) => (
      <div className="flex justify-center w-full overflow-x-auto">
        <table {...props} className="w-full">
          {children}
        </table>
      </div>
    )
  };

  return (
    <Markdown
      className={cn(baseStyles, className)}
      remarkPlugins={[remarkMath, remarkGfm]}
      rehypePlugins={[
        [rehypeKatex, {
          strict: false,
          trust: true,
          throwOnError: false,
          displayMode: true,
          output: 'html'
        }],
        rehypeRaw
      ]}
      components={components}
    >
      {content}
    </Markdown>
  );
}