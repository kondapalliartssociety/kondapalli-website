export function ProductSkeleton() {
  return (
    <article className="store-product-card store-skeleton-product">
      <div className="store-product-image store-skeleton-image" />
      <div className="store-product-card-copy">
        <div className="store-skeleton-text store-skeleton-text-short" />
        <h3 className="store-skeleton-text store-skeleton-text-title" />
        <div className="store-price-line">
          <span className="store-skeleton-text store-skeleton-text-price" />
        </div>
        <div className="store-skeleton-text store-skeleton-text-button" />
      </div>
    </article>
  );
}
