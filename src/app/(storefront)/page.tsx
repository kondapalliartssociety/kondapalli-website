import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { CategoryCard } from "@/components/storefront/category-card";
import { ProductCard } from "@/components/storefront/product-card";
import { getHomeCatalog } from "@/lib/storefront-data";

export const metadata = {
  description:
    "Explore handmade Kondapalli wooden toys, shaped by generations of traditional craftsmanship in Andhra Pradesh.",
};

export default function HomePage() {
  return (
    <main id="main-content">
      <Suspense fallback={<HomeLoading />}>
        <HomeContent />
      </Suspense>
    </main>
  );
}

async function HomeContent() {
  await connection();
  const catalog = await getHomeCatalog();
  const heroProduct = catalog.featured[0] ?? catalog.arrivals[0];
  const heroImage = heroProduct?.images[0];

  return (
    <>
      <section className="store-hero">
        <div className="store-hero-copy">
          <p className="store-eyebrow">A living craft from Andhra Pradesh</p>
          <h1>Little works of art, made to be treasured.</h1>
          <p className="store-hero-description">
            Meet the character-filled wooden toys of Kondapalli, shaped and
            painted by hand with generations of care.
          </p>
          <Link className="store-primary-link" href="/products">
            Explore the collection <span aria-hidden="true">→</span>
          </Link>
          <p className="store-hero-note">
            Handmade in Kondapalli, Andhra Pradesh
          </p>
        </div>
        <div className="store-hero-visual">
          {heroImage ? (
            <Image
              alt={`${heroProduct?.name ?? "Handcrafted Kondapalli wooden toy"} from the collection`}
              className="store-hero-photo"
              fill
              preload
              sizes="(max-width: 800px) 100vw, 52vw"
              src={heroImage.url}
            />
          ) : (
            <div className="store-hero-empty">
              <span>Handcrafted with care</span>
              <p>Discover the Kondapalli tradition</p>
            </div>
          )}
        </div>
      </section>

      <section className="store-intro-section">
        <p className="store-eyebrow">The art of Kondapalli</p>
        <h2>A heritage shaped by hand</h2>
        <p>
          For generations, artisans in Kondapalli have transformed softwood into
          expressive figures and scenes from everyday life. Each piece carries
          the warmth of its natural material and the care of the hands that
          brought it to life.
        </p>
        <Link className="store-text-link" href="/#story">
          Discover the craft <span aria-hidden="true">→</span>
        </Link>
      </section>

      <section aria-labelledby="featured-heading" className="store-section">
        <div className="store-section-heading">
          <div>
            <p className="store-eyebrow">Selected with care</p>
            <h2 id="featured-heading">Featured pieces</h2>
          </div>
          <Link className="store-text-link" href="/products">
            Shop all <span aria-hidden="true">→</span>
          </Link>
        </div>
        {catalog.featured.length > 0 ? (
          <div className="store-product-grid">
            {catalog.featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="store-empty-state">
            <h3>New handcrafted pieces are on their way</h3>
            <p>There are no featured products to show just yet.</p>
            <Link className="store-text-link" href="/products">
              Browse all available toys <span aria-hidden="true">→</span>
            </Link>
          </div>
        )}
      </section>

      <section
        aria-labelledby="categories-heading"
        className="store-section store-section-tinted"
      >
        <div className="store-section-heading">
          <div>
            <p className="store-eyebrow">Find something to love</p>
            <h2 id="categories-heading">Browse by category</h2>
          </div>
          <Link className="store-text-link" href="/categories">
            All categories <span aria-hidden="true">→</span>
          </Link>
        </div>
        {catalog.categories.length > 0 ? (
          <div className="store-category-grid">
            {catalog.categories.slice(0, 4).map((category) => (
              <CategoryCard category={category} key={category.id} />
            ))}
          </div>
        ) : (
          <div className="store-empty-state">
            <h3>Collections are being prepared</h3>
            <p>Our categories will appear here as they become available.</p>
          </div>
        )}
      </section>

      <section aria-labelledby="arrivals-heading" className="store-section">
        <div className="store-section-heading">
          <div>
            <p className="store-eyebrow">Fresh from the workshop</p>
            <h2 id="arrivals-heading">New arrivals</h2>
          </div>
          <Link className="store-text-link" href="/products?sort=newest">
            See the collection <span aria-hidden="true">→</span>
          </Link>
        </div>
        {catalog.arrivals.length > 0 ? (
          <div className="store-product-grid">
            {catalog.arrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="store-empty-state">
            <h3>The collection is taking shape</h3>
            <p>New arrivals will be shown here when they are available.</p>
          </div>
        )}
      </section>

      <section className="store-story-section" id="story">
        <div className="store-story-mark" aria-hidden="true">
          K
        </div>
        <div className="store-story-copy">
          <p className="store-eyebrow">Rooted in place, made by hand</p>
          <h2>Every toy has a story to tell.</h2>
          <p>
            Kondapalli Bommalu are more than playthings. They are a beloved
            expression of local artistry, built with patient handwork and
            painted with a sense of joy. Choosing a handmade piece helps keep
            this craft visible for the next generation.
          </p>
          <Link className="store-primary-link" href="/categories">
            Find your piece <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
    </>
  );
}

function HomeLoading() {
  return (
    <output aria-label="Loading the collection" className="store-loading">
      <span />
      <p>Gathering the collection...</p>
    </output>
  );
}
