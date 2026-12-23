"use client";

import { useState } from "react";
import {
  type CartProductPreview,
  useCart,
} from "@/components/storefront/cart-provider";
import { formatStorePrice } from "@/utils/storefront";

export function ProductPurchasePanel({
  product,
  price,
  originalPrice,
  stock,
}: {
  product: CartProductPreview;
  price: number;
  originalPrice: number | null;
  stock: number;
}) {
  const [quantity, setQuantity] = useState(1);
  const { addItem, message, ready } = useCart();
  const available = stock > 0;

  return (
    <div className="store-purchase-panel">
      <div className="store-detail-price">
        <span>{formatStorePrice(price)}</span>
        {originalPrice && originalPrice > price ? (
          <del>{formatStorePrice(originalPrice)}</del>
        ) : null}
      </div>
      <p
        className={
          available ? "store-stock-available" : "store-stock-unavailable"
        }
      >
        {available ? `${stock} available` : "Currently out of stock"}
      </p>
      <label className="store-quantity-label" htmlFor="product-quantity">
        Quantity
      </label>
      <div className="store-quantity-controls">
        <button
          aria-label="Decrease quantity"
          disabled={!available || quantity <= 1}
          onClick={() => setQuantity((value) => Math.max(1, value - 1))}
          type="button"
        >
          −
        </button>
        <input
          id="product-quantity"
          max={stock}
          min={1}
          onChange={(event) => {
            const next = Number(event.target.value);
            if (Number.isInteger(next))
              setQuantity(Math.min(stock, Math.max(1, next)));
          }}
          type="number"
          value={available ? quantity : 0}
          disabled={!available}
        />
        <button
          aria-label="Increase quantity"
          disabled={!available || quantity >= stock}
          onClick={() => setQuantity((value) => Math.min(stock, value + 1))}
          type="button"
        >
          +
        </button>
      </div>
      <button
        className="store-add-button"
        disabled={!available || !ready}
        onClick={() => void addItem(product, quantity)}
        type="button"
      >
        {!available ? "Out of stock" : ready ? "Add to cart" : "Loading bag"}
      </button>
      <p aria-live="polite" className="store-action-message">
        {message}
      </p>
    </div>
  );
}
