import Image from "next/image";

/** The founder's profile photo (public/arush.jpg). */
export function Avatar({ size, className = "" }: { size: number; className?: string }) {
  return (
    <Image
      src="/arush.jpg"
      alt="Arush Kumar Singh"
      width={size}
      height={size}
      className={`shrink-0 rounded-full object-cover ${className}`}
      style={{ width: size, height: size }}
      priority
    />
  );
}
