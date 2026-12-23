import type { ReactNode } from "react";
import "./storefront.css";
import { CartProvider } from "@/components/storefront/cart-provider";
import { SiteFooter } from "@/components/storefront/site-footer";
import { SiteHeader } from "@/components/storefront/site-header";

export default function StorefrontLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="storefront">
      <CartProvider>
        <a className="store-skip-link" href="#main-content">
          Skip to content
        </a>
        <SiteHeader />
        {children}
        <SiteFooter />
      </CartProvider>
    </div>
  );
}
