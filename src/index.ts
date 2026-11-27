export interface GeoSpec {
  label: string;
  value: string;
}

export interface GeoFaq {
  q: string;
  a: string;
}

export interface GeoProductInput {
  name: string;
  url: string;
  price: number;
  currency?: string;
  inStock: boolean;
  brand?: string;
  sku?: string;
  category?: string;
  description?: string;
  shippingSummary?: string;
  imageUrl?: string;
  storeName: string;
  locale?: "tr" | "en";
}

function stripHtml(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Extracts factual plain-text specs & Query Fan-Out FAQs grounded strictly in product fields. */
export function buildProductGeo(input: GeoProductInput): {
  specs: GeoSpec[];
  faqs: GeoFaq[];
} {
  const isTr = (input.locale ?? "tr") !== "en";
  const currency = input.currency ?? "TRY";
  const priceFmt = new Intl.NumberFormat(isTr ? "tr-TR" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(input.price);

  const specs: GeoSpec[] = [];
  if (input.brand) specs.push({ label: isTr ? "Marka" : "Brand", value: input.brand });
  if (input.category) specs.push({ label: isTr ? "Kategori" : "Category", value: input.category });
  if (input.sku) specs.push({ label: isTr ? "Stok Kodu (SKU)" : "SKU", value: input.sku });

  const dims = Array.from(
    new Set(
      (input.name.match(/\b(\d+\s*[xX×]\s*\d+\s*(?:cm|mm)?|\d+\s*(?:cm|mm)|Q\s*\d+)\b/gi) || []).map((m) =>
        m.replace(/\s+/g, " ").trim().toUpperCase()
      )
    )
  );
  if (dims.length > 0) {
    specs.push({ label: isTr ? "Ölçü / Bağlantı" : "Dimensions", value: dims.join(" · ") });
  }

  specs.push({
    label: isTr ? "Stok Durumu" : "Availability",
    value: input.inStock
      ? isTr
        ? "Stokta mevcut"
        : "In stock"
      : isTr
        ? "Tükendi"
        : "Out of stock",
  });
  if (input.price > 0) {
    specs.push({ label: isTr ? "Güncel Fiyat" : "Price", value: priceFmt });
  }
  specs.push({ label: isTr ? "Satıcı" : "Seller", value: input.storeName });

  const descPlain = stripHtml(input.description ?? "");
  const faqs: GeoFaq[] = isTr
    ? [
        {
          q: `${input.name} stokta var mı ve fiyatı nedir?`,
          a: input.inStock
            ? `${input.name} şu anda ${input.storeName} stoklarında mevcuttur. Güncel satış fiyatı ${priceFmt} olarak listelenmektedir.`
            : `${input.name} şu anda stokta tükendi olarak görünmektedir.`,
        },
        {
          q: `${input.name} özellikleri nelerdir?`,
          a:
            descPlain.slice(0, 260) ||
            `${input.name} ürününe ait temel özellikler: ${specs.map((s) => `${s.label}: ${s.value}`).join(", ")}.`,
        },
        {
          q: `${input.name} kargo ve iade koşulları nelerdir?`,
          a:
            input.shippingSummary ||
            `${input.storeName} siparişleri özenle paketlenip takip numarası ile kargolanır. Teslimattan itibaren 14 gün içinde kullanılmamış ürünlerde iade hakkı bulunur.`,
        },
      ]
    : [
        {
          q: `Is ${input.name} in stock and what is the price?`,
          a: input.inStock
            ? `${input.name} is currently in stock at ${input.storeName} for ${priceFmt}.`
            : `${input.name} is currently out of stock at ${input.storeName}.`,
        },
        {
          q: `What are the shipping and return terms for ${input.name}?`,
          a:
            input.shippingSummary ||
            `Orders from ${input.storeName} ship with tracking and include a 14-day return window for unused items in original packaging.`,
        },
      ];

  return { specs, faqs };
}

/** Generates valid Schema.org Product + Offer JSON-LD. */
export function buildProductJsonLd(input: GeoProductInput) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: input.name,
    description: stripHtml(input.description ?? input.name),
    ...(input.imageUrl ? { image: [input.imageUrl] } : {}),
    ...(input.sku ? { sku: input.sku } : {}),
    ...(input.brand ? { brand: { "@type": "Brand", name: input.brand } } : {}),
    offers: {
      "@type": "Offer",
      url: input.url,
      priceCurrency: input.currency ?? "TRY",
      price: Number(input.price.toFixed(2)),
      availability: input.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      seller: { "@type": "Organization", name: input.storeName },
    },
  };
}

/** Generates valid Schema.org FAQPage JSON-LD (always render matching plain text on page). */
export function buildFaqJsonLd(faqs: GeoFaq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

/** Generates a clean /llms.txt document for AI crawler discovery. */
export function generateLlmsTxt(params: {
  storeName: string;
  tagline: string;
  origin: string;
  email?: string;
  phone?: string;
  categories?: string[];
}): string {
  const base = params.origin.replace(/\/+$/, "");
  const lines = [
    `# ${params.storeName}`,
    "",
    `> ${params.tagline}`,
    "",
    ...(params.email ? [`Contact: ${params.email}`] : []),
    ...(params.phone ? [`Phone: ${params.phone}`] : []),
    "",
    "## Store Links",
    `- [Homepage](${base}/)`,
    `- [All Products](${base}/products)`,
    `- [Sitemap](${base}/sitemap.xml)`,
  ];
  if (params.categories?.length) {
    lines.push("", "## Categories", ...params.categories.map((c) => `- ${c}`));
  }
  return lines.join("\n") + "\n";
}
