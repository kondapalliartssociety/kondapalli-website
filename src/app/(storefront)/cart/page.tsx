import type { Metadata } from "next";
import { CustomerCartPage } from "@/components/storefront/customer-cart-page";

export const metadata: Metadata = {
  title: "Shopping bag",
  description: "Review the Kondapalli Bommalu pieces in your shopping bag.",
};

export default function CartPage() {
  return <CustomerCartPage />;
}
