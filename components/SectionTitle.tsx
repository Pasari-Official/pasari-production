import Link from "next/link";
import { ArrowRight } from "lucide-react";

type Props = {
  eyebrow: string;
  title: string;
  description?: string;
  /** Destination URL. Legacy: `link` may also carry the URL when it starts with "/". */
  href?: string;
  /** Link label (legacy) — or a URL if it starts with "/". */
  link?: string;
  /** Link label (preferred). */
  linkText?: string;
};

export function SectionTitle({ eyebrow, title, description, href, link, linkText }: Props) {
  const linkIsPath = !!link && link.startsWith("/");
  const target = href ?? (linkIsPath ? link : "/belanja");
  const label = linkText ?? (!linkIsPath && link ? link : "Lihat semua");
  return (
    <div className="section-title">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        {description ? <p>{description}</p> : null}
      </div>
      <Link href={target}>
        {label}
        <ArrowRight size={16} />
      </Link>
    </div>
  );
}
