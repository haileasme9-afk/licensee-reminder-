import Link from "next/link";

import { ShieldIcon } from "./icons";

export function Logo({
  href = "/",
  size = "md",
  showText = true,
}: {
  href?: string;
  size?: "sm" | "md" | "lg";
  showText?: boolean;
}) {
  const box = size === "lg" ? "h-11 w-11" : size === "sm" ? "h-8 w-8" : "h-9 w-9";
  const icon = size === "lg" ? "h-6 w-6" : size === "sm" ? "h-4 w-4" : "h-5 w-5";
  const text = size === "lg" ? "text-xl" : "text-base";

  return (
    <Link href={href} className="group inline-flex items-center gap-2.5">
      <span
        className={`${box} grid place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-indigo-600 text-white shadow-glow transition group-hover:scale-105`}
      >
        <ShieldIcon className={icon} />
      </span>
      {showText ? (
        <span className={`${text} font-semibold tracking-tight text-white`}>
          License<span className="text-brand-300">Guard</span>
        </span>
      ) : null}
    </Link>
  );
}
