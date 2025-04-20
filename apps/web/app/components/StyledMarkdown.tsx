import { cn } from "@/lib/utils";
import Markdown from "react-markdown";
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { coldarkDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import rehypeRaw from 'rehype-raw';
import 'katex/dist/katex.min.css';
import type { Components } from 'react-markdown';

interface StyledMarkdownProps {
  content: string;
  variant?: 'default' | 'message' | 'quiz';
  className?: string;
}

export default function StyledMarkdown({ content, variant = 'default', className }: StyledMarkdownProps) {
  
  // Define variants as before
  const variants = {
    default: `
      prose prose-slate max-w-full my-12
      /* Headings */
      [&>h1]:text-center [&>h1]:mx-auto [&>h1]:w-4/5 [&>h1]:text-[2.8rem]
      [&>h1]:font-normal [&>h1]:mb-12 [&>h1]:text-gray-800 [&>h1]:leading-relaxed [&>h1]:font-serif
      [&>h1]:pb-4 [&>h1]:border-x-[3px] [&>h1]:border-amber-400 
      [&>h2]:text-3xl [&>h2]:font-medium [&>h2]:text-[rgb(26_56_152)] [&>h2]:mt-20 [&>h2]:mb-6
      [&>h2]:relative [&>h2]:inline-block [&>h2]:px-2 
      [&>h2]:after:content-[''] [&>h2]:after:absolute [&>h2]:after:left-0 [&>h2]:after:right-0 
      [&>h2]:after:bottom-1 [&>h2]:after:h-4 [&>h2]:after:bg-yellow-200 [&>h2]:after:-z-10
      [&>h2]:after:opacity-70
      [&>h3]:text-xl [&>h3]:font-medium [&>h3]:text-cyan-700 [&>h3]:mt-6 [&>h3]:mb-3


      /* Paragraphs */
      [&>p]:text-black [&>p]:leading-relaxed [&>p]:mb-4 [&>p]:text-[17px]

      [&_pre]:bg-white w-full [&_pre]:mt-0 [&_pre]:pt-0

      /* Lists */
      [&>ul]:list-disc [&>ul]:text-gray-800 [&>ul]:leading-relaxed [&>ul]:pl-8 [&>ul]:mb-6
      [&>ol]:list-decimal [&>ol]:text-gray-800 [&>ol]:leading-relaxed [&>ol]:pl-8 [&>ol]:mb-6
      [&>ul>li]:mb-2 [&>ol>li]:mb-2

      /* Blockquotes */
      [&>blockquote]:border-l-4 [&>blockquote]:border-blue-500 [&>blockquote]:pl-6
      [&>blockquote]:py-4 [&>blockquote]:my-8 [&>blockquote]:bg-blue-50
      [&>blockquote]:rounded-r-xl [&>blockquote]:text-gray-700 [&>blockquote]:shadow-sm

      /* Inline text styling */
      [&_strong]:font-semibold [&_strong]:text-gray-900
      [&_em]:text-gray-800 [&_em]:italic

      /* Tables */
      [&_table]:w-1/2 [&_table]:my-8 [&_table]:border-collapse [&_table]:shadow-sm
      [&_table]:rounded-lg [&_table]:overflow-hidden
      [&_th]:bg-gray-100 [&_th]:p-4 [&_th]:border [&_th]:border-gray-200 [&_th]:text-left
      [&_td]:p-4 [&_td]:border [&_td]:border-gray-200
      [&_tr:hover]:bg-gray-50

      /* Math blocks */
      [&_.katex-display]:mb-8 text-lg

      /* Images */
      [&_img]:max-w-full [&_img]:rounded-xl [&_img]:my-8 [&_img]:shadow-md

      /* Mermaid diagrams */
      [&_.mermaid]:flex [&_.mermaid]:justify-center [&_.mermaid]:w-full [&_.mermaid]:my-8
    `,
    message: `
      prose prose-slate max-w-full my-0
      /* Headings */
      [&>h1]:text-2xl [&>h1]:font-medium [&>h1]:mb-4 [&>h1]:text-gray-800
      [&>h2]:text-xl [&>h2]:font-medium [&>h2]:text-gray-800 [&>h2]:mt-4 [&>h2]:mb-2
      [&>h3]:text-lg [&>h3]:font-medium [&>h3]:text-gray-800 [&>h3]:mt-3 [&>h3]:mb-2

      /* Paragraphs */
      [&>p]:text-base [&>p]:leading-relaxed [&>p]:mb-2 [&>p]:text-[rgb(32 32 32)]

      [&_pre]:bg-white w-full [&_pre]:mt-0 [&_pre]:pt-0

      /* Lists */
      [&>ul]:list-disc [&>ul]:text-gray-800 [&>ul]:leading-relaxed [&>ul]:pl-6 [&>ul]:mb-3
      [&>ol]:list-decimal [&>ol]:text-gray-800 [&>ol]:leading-relaxed [&>ol]:pl-6 [&>ol]:mb-3
      [&>ul>li]:mb-1 [&>ol>li]:mb-1

      /* Blockquotes */
      [&>blockquote]:border-l-4 [&>blockquote]:border-blue-500 [&>blockquote]:pl-4
      [&>blockquote]:py-2 [&>blockquote]:my-4 [&>blockquote]:bg-blue-50
      [&>blockquote]:rounded-r-xl [&>blockquote]:text-gray-700 [&>blockquote]:shadow-sm

      /* Inline text styling */
      [&_strong]:font-semibold [&_strong]:text-gray-900
      [&_em]:text-gray-800 [&_em]:italic

      /* Tables */
      [&_table]:w-full [&_table]:my-4 [&_table]:border-collapse [&_table]:shadow-sm
      [&_table]:rounded-lg [&_table]:overflow-hidden
      [&_th]:bg-gray-100 [&_th]:p-3 [&_th]:border [&_th]:border-gray-200 [&_th]:text-left [&_th]:text-sm
      [&_td]:p-3 [&_td]:border [&_td]:border-gray-200 [&_td]:text-sm
      [&_tr:hover]:bg-gray-50

      /* Math blocks */
      [&_.katex-display]:mb-4 text-base

      /* Images */
      [&_img]:max-w-full [&_img]:rounded-lg [&_img]:my-4 [&_img]:shadow-md

      /* Mermaid diagrams */
      [&_.mermaid]:flex [&_.mermaid]:justify-center [&_.mermaid]:w-full [&_.mermaid]:my-4
    `,
    quiz: `
      w-full
      
      /* Paragraphs */
      [&>p]:${className} 

      /* When inline class is applied, override block behaviors */
      [&.inline]:!inline [&.inline]:!inline-block
      [&.inline>p]:!inline [&.inline>p]:!m-0 [&.inline>p]:!p-0

    `
  };

  // Define components object with proper typing
  const components: Partial<Components> = {
    // Use type annotation for code component
    code: function CodeComponent({ className, children, ...props }: React.HTMLProps<HTMLElement>) {
      const match = /language-(\w+)/.exec(className || '');
      const language = match ? match[1] : '';
      const isInline = !match;
      
      if (isInline) {
        return (
          <code className="bg-gray-100 text-gray-800 px-1 sm:px-2 py-0.5 sm:py-1 rounded-md text-xs sm:text-sm font-mono" {...props}>
            {children}
          </code>
        );
      }
      
      return (
        <div className={cn(
          "flex justify-center w-full my-8",
          variant === 'message' && "my-4"
        )}>
          <div className={cn(
            "p-2 sm:p-4 bg-slate-800 rounded-xl overflow-hidden shadow-md",variant === 'message' ? "w-full" : " 2xl:w-[53%] xl:w-[56%] lg:w-[65%] w-full ",
          )}>
            <div className="rounded-t-xl overflow-hidden shadow-md">
              <div className="bg-gray-800 px-2 sm:px-4 py-2 text-gray-200 text-xs sm:text-sm font-mono">
                {language}
              </div>
              <SyntaxHighlighter
                style={coldarkDark}
                language={language}
                PreTag="div"
                className="text-xs sm:text-sm !my-0 !bg-gray-900 overflow-x-auto"
                customStyle={{
                  padding: '1rem',
                  margin: 0,
                  borderRadius: 0,
                  width: '100%',
                }}
              >
                {String(children).replace(/\n$/, '')}
              </SyntaxHighlighter>
            </div>
          </div>
        </div>
      );
    },
    
    // Table component
    table: ({ children, ...props }) => (
      <div className="flex justify-center w-full overflow-x-auto">
        <table {...props} className={cn(
          "w-1/2",
          variant === 'message' && "w-full"
        )}>
          {children}
        </table>
      </div>
    )
  };

  return (
    <Markdown
      className={cn(variants[variant], className)}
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