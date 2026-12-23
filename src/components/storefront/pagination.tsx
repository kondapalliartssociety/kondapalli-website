import Link from "next/link";

export function Pagination({
  page,
  pages,
  search,
  category,
  sort,
  basePath = "/products",
}: {
  page: number;
  pages: number;
  search?: string;
  category?: string;
  sort?: string;
  basePath?: string;
}) {
  if (pages < 2) return null;

  function pageUrl(nextPage: number): string {
    const params = new URLSearchParams();
    params.set("page", String(nextPage));
    if (search) params.set("search", search);
    if (category) params.set("category", category);
    if (sort && sort !== "newest") params.set("sort", sort);
    return `${basePath}?${params.toString()}`;
  }

  return (
    <nav aria-label="Product pages" className="store-pagination">
      {page > 1 ? (
        <Link href={pageUrl(page - 1)}>Previous</Link>
      ) : (
        <span aria-disabled="true">Previous</span>
      )}
      <span aria-current="page" className="store-pagination-current">
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <Link href={pageUrl(page + 1)}>Next</Link>
      ) : (
        <span aria-disabled="true">Next</span>
      )}
    </nav>
  );
}
