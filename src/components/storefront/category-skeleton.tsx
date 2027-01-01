import Link from "next/link";

export function CategorySkeleton() {
  return (
    <Link className="store-category-card store-skeleton-category" href="/categories">
      <div className="store-category-image store-skeleton-image" />
      <div className="store-category-copy">
        <h3 className="store-skeleton-text store-skeleton-text-title" />
        <p className="store-skeleton-text store-skeleton-text-desc" />
        <span className="store-skeleton-text store-skeleton-text-link" />
      </div>
    </Link>
  );
}
