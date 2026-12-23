import Image from "next/image";
import Link from "next/link";
import type { StoreCategory } from "@/lib/storefront-data";

export function CategoryCard({ category }: { category: StoreCategory }) {
  return (
    <Link className="store-category-card" href={`/categories/${category.slug}`}>
      <div className="store-category-image">
        {category.image ? (
          <Image
            alt={`${category.name} Kondapalli wooden toys`}
            fill
            loading="lazy"
            sizes="(max-width: 700px) 50vw, (max-width: 1050px) 50vw, 25vw"
            src={category.image}
            unoptimized
          />
        ) : (
          <span>Category image coming soon</span>
        )}
      </div>
      <div className="store-category-copy">
        <h3>{category.name}</h3>
        <p>
          {category.description ||
            "Explore handcrafted wooden toys in this collection."}
        </p>
        <span aria-hidden="true" className="store-text-link">
          Explore collection <span>→</span>
        </span>
      </div>
    </Link>
  );
}
