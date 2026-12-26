import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="store-footer" id="contact">
      <div className="store-footer-main">
        <div className="store-footer-brand">
          <Link className="store-brand store-footer-logo" href="/">
            <span aria-hidden="true" className="store-brand-mark">
              K
            </span>
            <span className="store-brand-copy">
              <span>Kondapalli</span>
              <small>Bommalu</small>
            </span>
          </Link>
          <p>
            Discover the warmth and character of handcrafted wooden toys from
            Kondapalli.
          </p>
        </div>
        <div className="store-footer-links">
          <h2>Explore</h2>
          <Link href="/products">Shop all toys</Link>
          <Link href="/categories">Browse categories</Link>
          <Link href="/#story">Our craft</Link>
        </div>
        <div className="store-footer-contact">
          <h2>Get in touch</h2>
          <p>Have a question about the collection or your order?</p>
          <Link href="/contact">Send us an enquiry</Link>
        </div>
      </div>
      <div className="store-footer-bottom">
        <span>Kondapalli Bommalu</span>
        <span>Made with respect for a living craft tradition.</span>
      </div>
    </footer>
  );
}
