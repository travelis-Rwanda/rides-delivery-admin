import type { Metadata } from "next";
import localFont from "next/font/local";

import "./globals.css";

// The same typeface as the mobile app.
const stolzl = localFont({
  src: [
    { path: "./fonts/Stolzl-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/Stolzl-Medium.ttf", weight: "500", style: "normal" },
    { path: "./fonts/Stolzl-Bold.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-stolzl",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Rides Admin", template: "%s · Rides Admin" },
  description: "Review registrations and monitor deliveries.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={stolzl.variable}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
