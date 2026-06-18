import type { NextConfig } from "next";
import { join } from "path";
import { execFileSync } from "child_process";
function getAppVersion(): string {
    if (process.env.NEXT_PUBLIC_APP_VERSION) {
        return process.env.NEXT_PUBLIC_APP_VERSION;
    }
    try {
        return execFileSync("git", ["describe", "--tags", "--always"], { encoding: "utf-8" }).trim();
    }
    catch {
        return "dev";
    }
}
const nextConfig: NextConfig = {
    env: {
        NEXT_PUBLIC_APP_VERSION: getAppVersion(),
    },
    transpilePackages: ["@yourbrand/shared"],
    eslint: {
        ignoreDuringBuilds: true,
    },
    output: "standalone",
    outputFileTracingRoot: join(__dirname, "../.."),
    compress: true,
    poweredByHeader: false,
    experimental: {
        optimizePackageImports: [],
    },
    webpack: (config, { isServer, dev }) => {
        if (!dev && !isServer) {
            config.optimization = {
                ...config.optimization,
                moduleIds: 'deterministic',
                splitChunks: {
                    chunks: 'all',
                    cacheGroups: {
                        default: false,
                        vendors: false,
                        framework: {
                            name: 'framework',
                            test: /[\\/]node_modules[\\/](react|react-dom|next)[\\/]/,
                            priority: 40,
                            enforce: true,
                        },
                        motion: {
                            name: 'motion',
                            test: /[\\/]node_modules[\\/](motion|framer-motion)[\\/]/,
                            priority: 35,
                            reuseExistingChunk: true,
                        },
                        recharts: {
                            name: 'recharts',
                            test: /[\\/]node_modules[\\/]recharts[\\/]/,
                            priority: 35,
                            reuseExistingChunk: true,
                        },
                        ui: {
                            name: 'ui',
                            test: /[\\/]node_modules[\\/](@radix-ui|lucide-react|class-variance-authority|clsx|tailwind-merge)[\\/]/,
                            priority: 30,
                            reuseExistingChunk: true,
                        },
                        lib: {
                            name: 'lib',
                            test: /[\\/]node_modules[\\/]/,
                            priority: 20,
                            minChunks: 1,
                            reuseExistingChunk: true,
                        },
                        commons: {
                            name: 'commons',
                            minChunks: 2,
                            priority: 10,
                            reuseExistingChunk: true,
                        },
                    },
                },
            };
        }
        return config;
    },
};
export default nextConfig;
