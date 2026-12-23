"use client";

import { useCart } from "@/components/storefront/cart-provider";
import type { StoreProduct } from "@/lib/storefront-data";

export function CartQuickAdd({ product }: { product: StoreProduct }) {
  const { addItem, cart, ready, removeItem, setQuantity } = useCart();
  const available = product.stock > 0;
  const cartItem = cart.items.find((item) => item.productId === product.id);

  return cartItem ? (
    <fieldset className="store-card-quantity-controls">
      <legend className="store-visually-hidden">
        Quantity for {product.name}
      </legend>
      <button
        aria-label={`Decrease ${product.name} quantity`}
        disabled={!ready}
        onClick={() =>
          void (cartItem.quantity === 1
            ? removeItem(product.id)
            : setQuantity(product.id, cartItem.quantity - 1))
        }
        type="button"
      >
        −
      </button>
      <span aria-live="polite">{cartItem.quantity}</span>
      <button
        aria-label={`Increase ${product.name} quantity`}
        disabled={!ready || !available || cartItem.quantity >= product.stock}
        onClick={() => void setQuantity(product.id, cartItem.quantity + 1)}
        type="button"
      >
        +
      </button>
    </fieldset>
  ) : (
    <button
      className="store-card-add-button"
      disabled={!available || !ready}
      onClick={() =>
        void addItem(
          {
            productId: product.id,
            name: product.name,
            slug: product.slug,
            imageUrl: product.images[0]?.url ?? null,
            categoryName: product.category.name,
            categorySlug: product.category.slug,
            price: product.price,
            originalPrice: product.originalPrice,
            stock: product.stock,
          },
          1,
        )
      }
      type="button"
    >
      {!available ? "Out of stock" : ready ? "Add to bag" : "Loading bag"}
    </button>
  );
}
