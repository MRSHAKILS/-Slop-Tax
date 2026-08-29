import type { Metadata } from "next";
import { Courier_Prime } from "next/font/google";
import "./globals.css";

const courier = Courier_Prime({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-courier",
});

export const metadata: Metadata = {
  title: "Slop Tax",
  description:
    "Municipal assessment of derivative interface design. Itemized billing for aesthetic noncompliance.",
  applicationName: "Slop Tax",
  openGraph: {
    title: "Slop Tax",
    description:
      "Municipal assessment of derivative interface design. Itemized billing for aesthetic noncompliance.",
    type: "website",
    siteName: "Slop Tax",
  },
  twitter: {
    card: "summary",
    title: "Slop Tax",
    description:
      "Municipal assessment of derivative interface design. Itemized billing for aesthetic noncompliance.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${courier.variable} h-full`}>
      <body className={`${courier.className} min-h-full`}>{children}</body>
    </html>
  );
}
