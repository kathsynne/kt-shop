import Link from "next/link";
import type { Product } from "@/lib/types";
import { formatPrice } from "@/lib/utils";

export default function ProductCard({
  p,
  category,
  showBadge = false,
}: {
  p: Product;
  category?: string;
  showBadge?: boolean;
}) {
  return (
    <Link href={`/p/${encodeURIComponent(p.slug)}`} className="card fade-in">
      <div className="card-img">
        {p.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.image_url} alt={p.name} loading="lazy" />
        ) : (
          <span className="ph" aria-hidden="true">KT</span>
        )}
        {showBadge && p.is_featured ? <span className="badge">Pick</span> : null}
      </div>
      <div className="card-body">
        {category ? <span className="card-cat">{category}</span> : null}
        <span className="card-name">{p.name}</span>
        {p.short_description ? <span className="card-desc">{p.short_description}</span> : null}
        <span className="card-foot">
          <span className="price">{formatPrice(p.price)}</span>
          <span className="view">ดูสินค้า ↗</span>
        </span>
      </div>
    </Link>
  );
}
