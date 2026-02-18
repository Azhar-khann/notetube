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
  title: {
    default: "Notetube | Turn YouTube into a Self-Paced Educational Platform",
    template: "%s | Notetube",
  },
  description: "Notetube is a self-paced YouTube education platform for solo learners. Summarize any YouTube video with AI — get breakdowns, quizzes, timestamped notes, and personalized learning paths.",
  keywords: [
    "youtube video summarizer",
    "youtube summarizer",
    "youtube education",
    "self learning",
    "self-paced learning",
    "solo learners",
    "AI video summarizer",
    "YouTube learning platform",
    "timestamped notes",
    "video breakdowns",
    "learning paths",
    "youtube study tool",
    "youtube timestamp",
  ],
  openGraph: {
    title: "Notetube | Turn YouTube into Your Personal Learning Hub",
    description: "Stop passive watching. Start active learning. Organize videos into collections, get AI breakdowns, take timestamped notes, and track your progress.",
    type: "website",
    locale: "en_US",
    siteName: "Notetube",
    images: [
      {
        url: "/opengraph-image.jpg",
        width: 1200,
        height: 630,
        alt: "Notetube — Self-Paced YouTube Education Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Notetube | Turn YouTube into Your Personal Learning Hub",
    description: "Stop passive watching. Start active learning. Organize videos into collections, get AI breakdowns, take timestamped notes, and track your progress.",
    images: ["/opengraph-image.jpg"],
  },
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
