import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  async redirects() {
    const aliases: [string, string][] = [
      ["/login", "/signin"],
      ["/mother/screening", "/mom/epds"],
      ["/mother/settings", "/mom/privacy"],
      ["/mother/:path*", "/mom/:path*"],
      ["/doctor", "/clinic"],
      ["/doctor/alerts", "/clinic"],
      ["/doctor/patients", "/clinic/mothers"],
      ["/doctor/appointments", "/clinic/appointments"],
      ["/asha/tasks", "/asha"],
      ["/asha/mothers", "/asha"],
      ["/asha/offline", "/asha"],
      ["/family/requests", "/family"],
      ["/family/connection", "/family"],
      ["/family/guidance", "/family"],
      ["/admin/users", "/admin"],
    ];
    return aliases.map(([source, destination]) => ({ source, destination, permanent: false }));
  },
};

export default withNextIntl(nextConfig);
