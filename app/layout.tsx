import type { Metadata } from "next";
import Script from "next/script";
import { env } from "cloudflare:workers";
import "./globals.css";
import "./intelligence.css";
import "./onboarding.css";
import "./landing.css";
import "./landing-mobile.css";
import "./trial.css";
import "./privacy.css";
import "./support.css";

export const metadata: Metadata = {
  title: "Clareia · Seu assistente financeiro inteligente",
  description: "Registre receitas e despesas por áudio ou texto, acompanhe seu mês e receba orientações com base nos dados da sua vida pessoal ou do MEI.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Clareia" },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pixelId = env.META_PIXEL_ID?.trim();
  const validPixelId = pixelId && /^\d+$/.test(pixelId) ? pixelId : null;
  return (
    <html lang="pt-BR">
      <body className="antialiased">
        {validPixelId && <Script id="meta-pixel" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${validPixelId}');fbq('track','PageView');`}</Script>}
        {children}
      </body>
    </html>
  );
}
