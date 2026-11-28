import type { Metadata } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "EWU MindCare — University Psychological Support & Counseling",
  description:
    "Confidential university psychological support, counseling appointment scheduling, and guided student care for EWU.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F4F7FC] text-[#263449] antialiased">
        {children}
      </body>
    </html>
  );
}
