import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  transpilePackages: ["@ssn/db", "@ssn/domain", "@ssn/ui"],
};

export default config;
