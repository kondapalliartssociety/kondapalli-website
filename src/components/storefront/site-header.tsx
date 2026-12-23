"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/components/storefront/cart-provider";

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { cart, customer, message } = useCart();

  return (
    <header className="store-header">
      <div className="store-topline">
        <p>Handcrafted heritage from Kondapalli, Andhra Pradesh</p>
      </div>
      <div className="store-header-main">
        <Link
          aria-label="Kondapalli Bommalu home"
          className="store-brand"
          href="/"
          onClick={() => setMenuOpen(false)}
        >
          <span aria-hidden="true" className="store-brand-mark">
            K
          </span>
          <span className="store-brand-copy">
            <span>Kondapalli</span>
            <small>Bommalu</small>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="store-desktop-nav">
          <Link href="/">Home</Link>
          <Link href="/products">Shop</Link>
          <Link href="/categories">Categories</Link>
          <Link href="/#contact">Contact</Link>
        </nav>

        <div className="store-header-tools">
          <search aria-label="Site">
            <form action="/products" className="store-header-search">
              <label className="visually-hidden" htmlFor="site-search">
                Search products
              </label>
              <input
                id="site-search"
                maxLength={100}
                name="search"
                placeholder="Search toys"
                type="search"
              />
              <button aria-label="Search products" type="submit">
                <svg
                  aria-hidden="true"
                  fill="none"
                  height="18"
                  viewBox="0 0 24 24"
                  width="18"
                >
                  <circle
                    cx="10.8"
                    cy="10.8"
                    r="6.8"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                  <path
                    d="m16 16 4.1 4.1"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                </svg>
              </button>
            </form>
          </search>
          <Link
            aria-label={`Shopping bag, ${cart.itemCount} ${
              cart.itemCount === 1 ? "item" : "items"
            }`}
            className="store-cart-button"
            href="/cart"
          >
            <svg
              aria-hidden="true"
              fill="none"
              height="20"
              viewBox="0 0 24 24"
              width="20"
            >
              <path
                d="M5 8h14l1 12H4L5 8Z"
                stroke="currentColor"
                strokeLinejoin="round"
                strokeWidth="1.5"
              />
              <path
                d="M9 9V6a3 3 0 0 1 6 0v3"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="1.5"
              />
            </svg>
            <span className="store-cart-label">Bag</span>
            <span aria-hidden="true" className="store-cart-count">
              {cart.itemCount}
            </span>
          </Link>
          <Link
            className="store-account-link"
            href={customer ? "/account" : "/login"}
          >
            {customer ? "Account" : "Login"}
          </Link>
          <button
            aria-controls="store-mobile-navigation"
            aria-expanded={menuOpen}
            aria-label={
              menuOpen ? "Close navigation menu" : "Open navigation menu"
            }
            className="store-menu-button"
            onClick={() => setMenuOpen(!menuOpen)}
            type="button"
          >
            <span aria-hidden="true">{menuOpen ? "Close" : "Menu"}</span>
          </button>
        </div>
      </div>
      {menuOpen ? (
        <nav
          aria-label="Mobile navigation"
          className="store-mobile-nav"
          id="store-mobile-navigation"
        >
          <Link href="/" onClick={() => setMenuOpen(false)}>
            Home
          </Link>
          <Link href="/products" onClick={() => setMenuOpen(false)}>
            Shop
          </Link>
          <Link href="/categories" onClick={() => setMenuOpen(false)}>
            Categories
          </Link>
          <Link href="/#contact" onClick={() => setMenuOpen(false)}>
            Contact
          </Link>
          <Link href="/cart" onClick={() => setMenuOpen(false)}>
            Shopping bag ({cart.itemCount})
          </Link>
          <Link
            href={customer ? "/account" : "/login"}
            onClick={() => setMenuOpen(false)}
          >
            {customer ? "My account" : "Login"}
          </Link>
        </nav>
      ) : null}
      <p aria-live="polite" className="store-visually-hidden">
        {message}
      </p>
    </header>
  );
}
