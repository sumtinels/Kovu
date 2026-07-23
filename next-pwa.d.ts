// next-pwa (v5.6.0) ships no type declarations and predates Next.js 16's
// TypeScript config typings. This minimal ambient declaration is enough for
// the `withPWA(pluginOptions)(nextConfig)` usage in next.config.ts.
declare module "next-pwa" {
  import type { NextConfig } from "next";

  interface PWAOptions {
    dest?: string;
    disable?: boolean;
    register?: boolean;
    scope?: string;
    sw?: string;
    skipWaiting?: boolean;
    [key: string]: unknown;
  }

  export default function withPWA(
    options?: PWAOptions
  ): (nextConfig?: NextConfig) => NextConfig;
}
