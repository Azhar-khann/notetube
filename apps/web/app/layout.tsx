import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import ReactQueryProvider from "./reactQueryProvider";
import {ClerkProvider} from '@clerk/nextjs'
import AuthProvider from "./AuthProvider";
import { Analytics } from '@vercel/analytics/next';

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
  keywords: "YouTube learning, AI learning assistant, interactive learning, video learning, educational tools, YouTube notes",
  openGraph: {
    title: "Notetube | Your AI Learning Companion for YouTube",
    description: "Transform passive YouTube watching into active learning with AI-powered notes, quizzes, and personalized assistance.",
    images: ["/og-image.jpg"],
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Notetube | Transform How You Learn from YouTube",
    description: "AI-powered learning assistant that helps you get the most from educational YouTube content.",
    images: ["/og-image.jpg"],
  },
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
        </body>
        </html>
        </AuthProvider>
    </ClerkProvider>
  );
}
