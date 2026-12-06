/** @type {import("next").NextConfig} */
const nextConfig={
  poweredByHeader:false,
  reactStrictMode:true,
  serverExternalPackages:["pdfjs-dist","unpdf"]
};
export default nextConfig;
