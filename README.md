# @satisla/ecommerce-geo-kit

Zero-dependency TypeScript toolkit for **E-Commerce GEO (Generative Engine Optimization)** — built for Google AI Overviews, AI Mode (**Query Fan-Out**), ChatGPT Search, and Perplexity.

Created and used in production across all **[Satisla](https://satisla.com)** stores.

## What It Does

- **`buildProductGeo()`**: Extracts factual plain-text technical specs and Query Fan-Out FAQs from your product data (zero hallucination, 100% SSR-ready)
- **`buildProductJsonLd()`**: Valid Schema.org `Product` + `Offer` structured data
- **`buildFaqJsonLd()`**: Valid Schema.org `FAQPage` structured data matching your visible plain-text FAQ 1:1
- **`generateLlmsTxt()`**: Generates a clean `/llms.txt` index for AI search crawlers

## Installation

```bash
npm install @satisla/ecommerce-geo-kit
```

## Quick Example (Next.js App Router)

```tsx
import { buildProductGeo, buildFaqJsonLd } from "@satisla/ecommerce-geo-kit";

export function ProductGeoBlock({ product }: { product: any }) {
  const { specs, faqs } = buildProductGeo({
    name: product.name,
    url: `https://example.com/products/${product.slug}`,
    price: product.price,
    inStock: product.stock > 0,
    sku: product.sku,
    storeName: "My Store",
    locale: "tr",
  });

  return (
    <section>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildFaqJsonLd(faqs)) }}
      />
      <dl>
        {specs.map((s) => (
          <div key={s.label}>
            <dt>{s.label}</dt>
            <dd>{s.value}</dd>
          </div>
        ))}
      </dl>
      {faqs.map((f) => (
        <details key={f.q} open>
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}
    </section>
  );
}
```

## License

MIT © [Satisla](https://satisla.com)
