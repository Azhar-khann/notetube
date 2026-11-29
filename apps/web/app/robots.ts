import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://notetubeai.com";

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/dashboard",
          "/library",
          "/profile",
          "/goals",
          "/notifications",
          "/roadmap",
          "/collection/",
          "/authcallback",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
