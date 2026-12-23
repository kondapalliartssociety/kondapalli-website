import Image from "next/image";
import Link from "next/link";
import { CartQuickAdd } from "@/components/storefront/cart-quick-add";
import type { StoreProduct } from "@/lib/storefront-data";
import { formatStorePrice } from "@/utils/storefront";

export function ProductCard({ product }: { product: StoreProduct }) {
  const image = product.images[0];

  return (
    <article className="store-product-card">
      <Link
        aria-label={`View ${product.name}`}
        className="store-product-image"
        href={`/products/${product.slug}`}
      >
        {image ? (
          <Image
            alt={product.name}
            fill
            quality={75}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            src={image.url}
          />
        ) : (
          <span className="store-image-empty">Image coming soon</span>
        )}
        {product.isFeatured ? (
          <span className="store-featured-badge">Featured</span>
        ) : null}
      </Link>
      <div className="store-product-card-copy">
        <Link
          className="store-product-category"
          href={`/categories/${product.category.slug}`}
        >
          {product.category.name}
        </Link>
        <h3>
          <Link href={`/products/${product.slug}`}>{product.name}</Link>
        </h3>
        <div className="store-price-line">
          <span>{formatStorePrice(product.price)}</span>
          {product.originalPrice && product.originalPrice > product.price ? (
            <del>{formatStorePrice(product.originalPrice)}</del>
          ) : null}
        </div>
        <CartQuickAdd product={product} />
      </div>
    </article>
  );
}
