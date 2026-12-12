export default function Avatar({
  name,
  src,
  size = 40,
  className = "",
}: {
  name: string;
  src?: string | null;
  size?: number;
  className?: string;
}) {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("") || "?";

  const style = { width: size, height: size, fontSize: Math.max(11, size * 0.38) };

  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={name}
      style={style}
      className={`shrink-0 rounded-full object-cover ${className}`}
    />
  ) : (
    <span
      aria-hidden
      style={style}
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-rose to-[#f2a0b8] font-medium text-white ${className}`}
    >
      {initials}
    </span>
  );
}