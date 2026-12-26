"use client";

import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/components/storefront/cart-provider";
import { formatStorePrice } from "@/utils/storefront";

export function CustomerCartPage() {
  const { cart, ready, message, setQuantity, removeItem } = useCart();

  if (!ready) {
    return (
      <div className="store-page">
        <output
          aria-label="Loading your shopping bag"
          className="store-loading"
        >
          <span />
          <p>Loading your shopping bag...</p>
        </output>
      </div>
    );
  }

  return (
    <main className="store-page store-cart-page" id="main-content">
      <div className="store-page-heading">
        <p className="store-eyebrow">Your selection</p>
        <h1>Shopping bag</h1>
      </div>
      {cart.unavailableCount > 0 ? (
        <output className="store-cart-notice">
          {cart.unavailableCount} unavailable{" "}
          {cart.unavailableCount === 1 ? "item is" : "items are"} no longer
          included in your bag.
        </output>
      ) : null}
      {cart.adjustedCount > 0 ? (
        <output className="store-cart-notice">
          Some quantities were adjusted to match current stock.
        </output>
      ) : null}
      {message ? (
        <output aria-live="polite" className="store-cart-notice">
          {message}
        </output>
      ) : null}

      {cart.items.length === 0 ? (
        <div className="store-empty-state store-cart-empty">
          <h2>Your bag is waiting for a handcrafted piece</h2>
          <p>Explore the collection and find something made to be treasured.</p>
          <Link className="store-primary-link" href="/products">
            Explore the collection
          </Link>
        </div>
      ) : (
        <div className="store-cart-layout">
          <section
            aria-label="Items in your shopping bag"
            className="store-cart-items"
          >
            {cart.items.map((item) => (
              <article className="store-cart-item" key={item.productId}>
                <Link
                  aria-label={`View ${item.name}`}
                  className="store-cart-item-image"
                  href={`/products/${item.slug}`}
                >
                  {item.imageUrl ? (
                    <Image
                      alt={item.name}
                      fill
                      sizes="(max-width: 640px) 30vw, 160px"
                      src={item.imageUrl}
                    />
                  ) : (
                    <span>Image coming soon</span>
                  )}
                </Link>
                <div className="store-cart-item-info">
                  <Link
                    className="store-product-category"
                    href={`/categories/${item.categorySlug}`}
                  >
                    {item.categoryName}
                  </Link>
                  <h2>
                    <Link href={`/products/${item.slug}`}>{item.name}</Link>
                  </h2>
                  <p className="store-cart-item-price">
                    {formatStorePrice(item.price)}
                  </p>
                  <label className="store-cart-quantity">
                    <span>Quantity</span>
                    <select
                      aria-label={`Quantity for ${item.name}`}
                      onChange={(event) =>
                        void setQuantity(
                          item.productId,
                          Number(event.target.value),
                        )
                      }
                      value={item.quantity}
                    >
                      {Array.from(
                        {
                          length: Math.min(
                            item.stock,
                            Math.max(20, item.quantity),
                          ),
                        },
                        (_, index) => index + 1,
                      ).map((quantity) => (
                        <option key={quantity} value={quantity}>
                          {quantity}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    className="store-remove-button"
                    onClick={() => void removeItem(item.productId)}
                    type="button"
                  >
                    Remove
                  </button>
                </div>
                <p className="store-cart-line-total">
                  {formatStorePrice(item.price * item.quantity)}
                </p>
              </article>
            ))}
          </section>
          <aside aria-label="Order summary" className="store-cart-summary">
            <h2>Summary</h2>
            <div>
              <span>Subtotal</span>
              <span>{formatStorePrice(cart.subtotal)}</span>
            </div>
            <div className="store-cart-total">
              <span>Total</span>
              <span>{formatStorePrice(cart.total)}</span>
            </div>
            <p>
              Delivery is currently free. Review your order before placing it.
            </p>
            <Link className="store-primary-link" href="/checkout">
              Continue to checkout
            </Link>
            <Link className="store-secondary-button" href="/products">
              Continue shopping
            </Link>
          </aside>
        </div>
      )}
    </main>
  );
}
