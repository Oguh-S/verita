import Image from "next/image";
import Link from "next/link";

type BrandLockupProps = {
  className?: string;
  priority?: boolean;
};

export default function BrandLockup({ className = "logo", priority = false }: BrandLockupProps) {
  return (
    <Link href="/" className={`brandLockup ${className}`} aria-label="Verita home">
      <Image
        src="/verita-mark.png"
        alt=""
        width={64}
        height={34}
        className="brandMark"
        priority={priority}
      />
      <span className="brandWordmark">verita<span className="brandDot">.</span></span>
    </Link>
  );
}
