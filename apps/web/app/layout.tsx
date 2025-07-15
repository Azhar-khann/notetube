import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import ReactQueryProvider from "./reactQueryProvider";
import {ClerkProvider} from '@clerk/nextjs'
import AuthProvider from "./AuthProvider";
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

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: "Notetube | Transform YouTube into an Interactive Learning Experience",
  description: "Notetube is an AI-powered learning platform that helps you organize, understand, and master YouTube content with notes, quizzes, chat, and summaries.",
  keywords: "YouTube learning, Youtube university, AI learning assistant, interactive learning, video learning, educational tools, YouTube notes",
  openGraph: {
    title: "Notetube | Your AI Learning Companion for YouTube",
    description: "Transform passive YouTube watching into active learning with AI-powered notes, quizzes, and personalized assistance.",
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
        <AuthProvider>
        <html lang="en">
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
            
        </body>
        </html>
        </AuthProvider>
    </ClerkProvider>
  );
}
