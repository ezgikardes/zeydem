import Hero from "../../src/components/Hero";
import HomeProducts from "../../src/components/HomeProducts";
import Testimonials from "../../src/components/Testimonials";
import type { Product } from "../../src/lib/product";
import { BACKEND_TIMEOUT_MS } from "../../src/lib/backend";

// Render on every visit, not once at build time
export const dynamic = "force-dynamic";

// Unlike /urunler, a failing backend must not make this an error page:
// only the products section says it could not load.
async function loadProducts(): Promise<Product[] | null> {
  try {
    const response = await fetch(`${process.env.BACKEND_URL}/products`, {
      signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`Backend answered ${response.status} for /products`);
    }
    const body: unknown = await response.json();
    // Only checks that a list came back
    if (!Array.isArray(body)) {
      throw new Error("Backend did not answer a list for /products");
    }
    return body;
  } catch (error) {
    console.error("Home page could not load the products", error);
    return null;
  }
}

export default async function HomePage() {
  const products = await loadProducts();

  return (
    <main>
      <Hero />
      <HomeProducts products={products} />
      <Testimonials />
    </main>
  );
}
