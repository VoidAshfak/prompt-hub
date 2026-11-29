/** @type {import('next').NextConfig} */
const nextConfig = {
    images: {
        remotePatterns: [
            {
                hostname: "*",
            },
            // avatars of the demo users created by `npm run seed:demo`
            {
                protocol: "https",
                hostname: "api.dicebear.com",
            }
        ]
    }
};

export default nextConfig;
