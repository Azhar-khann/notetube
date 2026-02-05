import type { Metadata } from "next";
import localFont from "next/font/local";
import { Noto_Serif } from 'next/font/google';
import "./globals.css";
import ReactQueryProvider from "./reactQueryProvider";
import {ClerkProvider} from '@clerk/nextjs'
import { Analytics } from '@vercel/analytics/next';
import Script from 'next/script'; 

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});
const notoSerif = Noto_Serif({
  weight: ['400', '500', '600', '700'],
  subsets: ['latin'],
  variable: '--font-noto-serif',
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: "Notetube | Turn YouTube into Your Personal Learning Hub",
  description: "Stop passive watching. Start active learning. Notetube organizes YouTube videos into collections and provides AI-powered breakdowns, quizzes, timestamped notes, and learning paths to help you master any subject.",
  keywords: "YouTube learning, AI learning platform, video breakdowns, YouTube quizzes, timestamped notes, learning paths, progress tracking, YouTube collections, educational tools",
  openGraph: {
    title: "Notetube | Turn YouTube into Your Personal Learning Hub",
    description: "Stop passive watching. Start active learning. Organize videos into collections, get AI breakdowns, take timestamped notes, and track your progress.",
    type: "website",
    locale: "en_US",
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en" className={notoSerif.variable}>
      <body
          className={`${geistSans.variable} ${geistMono.variable} antialiased ` }
      >
          <ReactQueryProvider>
          {children}
          <Analytics debug={false}/>
          </ReactQueryProvider>
          
          {/* Microsoft Clarity */}
          <Script
            id="clarity-script"
            strategy="afterInteractive"
          >
            {`
              (function(c,l,a,r,i,t,y){
                  c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                  t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                  y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
              })(window, document, "clarity", "script", "sf6a11u7yz");
            `}
          </Script>
          <Script src="https://cdn.jsdelivr.net/npm/katex@0.16.4/dist/katex.min.js" strategy="afterInteractive" />
          <Script src="https://cdn.jsdelivr.net/npm/katex@0.16.4/dist/contrib/copy-tex.js" strategy="afterInteractive" />
          
          
          
      </body>
      </html>
       
    </ClerkProvider>
  );
}
