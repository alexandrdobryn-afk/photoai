import type { Metadata } from "next";
import "../styles/globals.css";
import { Providers } from "@/components/providers";
import { Toaster } from "react-hot-toast";

export const metadata: Metadata = {
  title: "PhotoAI — Your Identity, Any Scene",
  description:
    "Generate photorealistic images of yourself in any scene with full face and body consistency.",
  openGraph: {
    title: "PhotoAI",
    description: "Generate photorealistic images of yourself in any scene",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>
          {children}
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                background: "#18181f",
                color: "#e8e8ed",
                border: "1px solid #2c2c38",
                fontFamily: "var(--font-body)",
                fontSize: "14px",
              },
              success: { iconTheme: { primary: "#e8ff47", secondary: "#0a0a0f" } },
              error: { iconTheme: { primary: "#ef4444", secondary: "#0a0a0f" } },
            }}
          />
        </Providers>
      </body>
    </html>
  );
}
