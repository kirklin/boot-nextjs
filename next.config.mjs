import withNextIntl from "next-intl/plugin";

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
        pathname: "/**",
      },
    ],
  },
  // pi-ai loads each provider's API on first use through imports a bundler cannot follow.
  serverExternalPackages: ["@earendil-works/pi-ai", "@earendil-works/pi-agent-core", "@earendil-works/pi-schema"],
  // Security headers
  headers: async () => [
    {
      source: "/(.*)",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
  ],
  // Optimize heavy package imports for faster dev & smaller bundles
  experimental: {
    // Lets src/app/global-not-found.tsx answer addresses that match no route.
    globalNotFound: true,
    optimizePackageImports: ["lucide-react", "recharts"],
    // `typescript` is aliased to @typescript/typescript6, which ships bin/tsc6
    // instead of bin/tsc so it does not collide with @typescript/native.
    // Next 16.3 defaults to the tsc CLI, so keep it on the TypeScript API.
    useTypeScriptCli: false,
  },
};

// Wrap the config with the next-intl plugin
// Make sure the path to your i18n config file is correct
export default withNextIntl("./src/lib/i18n/index.ts")(nextConfig);
