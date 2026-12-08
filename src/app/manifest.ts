import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "IZIMMO", short_name: "IZIMMO", description: "Vendez mieux. Achetez autrement.", lang: "fr", start_url: "/espace", display: "standalone",
    background_color: "#f2f3ee", theme_color: "#1e3b2f",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
