import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  images: {
    // Solo se optimizan rutas propias conocidas y sin query string.
    localPatterns: [
      { pathname: "/api/imagenes/**", search: "" },
      { pathname: "/brand/**", search: "" },
    ],
  },

  experimental: {
    serverActions: {
      // Vercel acepta máx. 4.5 MB por solicitud (Server Actions incluidas). Las fotos se
      // comprimen en el navegador antes de subir; esto es el techo de seguridad.
      bodySizeLimit: "4mb",
    },
  },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        source: "/admin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
