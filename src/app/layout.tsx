import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

export const metadata: Metadata = {
  title: "چالش سرعت عمل | مسابقه ۷ روزه هیئت دانشگاه",
  description:
    "مسابقه‌ی ۷ روزه‌ی تایپ سریع و دقیق؛ هر روز یک متن اختصاصی به صورت تصویر غیرقابل کپی، حداکثر ۶ امتیاز در روز و جدول لیدربرد زنده.",
  icons: {
    icon: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#173b32",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body className="antialiased bg-background text-foreground">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
