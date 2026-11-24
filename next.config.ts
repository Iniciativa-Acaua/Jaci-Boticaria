import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  async redirects() {
    return [
      { source: "/perfumes", destination: "/catalogo?tipo=perfume", permanent: false },
      { source: "/roupas", destination: "/catalogo?tipo=roupa", permanent: false },
      { source: "/destaques", destination: "/catalogo?destaques=1", permanent: false },
    ];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};



export default nextConfig;

