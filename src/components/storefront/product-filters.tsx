import type { ProductSort, StoreCategory } from "@/lib/storefront-data";

export function ProductFilters({
  categories,
  search,
  categorySlug,
  sort,
}: {
  categories: StoreCategory[];
  search: string;
  categorySlug: string;
  sort: ProductSort;
}) {
  return (
    <form action="/products" className="store-product-filters">
      <label>
        <span>Search by name</span>
        <input
          defaultValue={search}
          maxLength={100}
          name="search"
          placeholder="Try a toy name"
          type="search"
        />
      </label>
      <label>
        <span>Category</span>
        <select defaultValue={categorySlug} name="category">
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.slug}>
              {category.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>Sort by</span>
        <select defaultValue={sort} name="sort">
          <option value="newest">Newest</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
      </label>
      <button className="store-filter-button" type="submit">
        Apply filters
      </button>
    </form>
  );
}
