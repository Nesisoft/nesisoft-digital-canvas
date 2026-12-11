import { useState } from "react";
import { Blocks } from "lucide-react";
import { cn } from "@/lib/utils";
import { techList, type Tech } from "@/lib/techLogos";

/**
 * A technology's logo on a light tile (brand logos are drawn for light
 * backgrounds, and several are black), or a neutral icon when it has no
 * logo. The name always sits beside it in text, so the image is decorative.
 */
export function TechMark({ tech, size = "md" }: { tech: Tech; size?: "sm" | "md" }) {
  const [broken, setBroken] = useState(false);
  const box = size === "md" ? "h-14 w-14 rounded-xl" : "h-7 w-7 rounded-full";
  if (!tech.logo || broken) {
    return (
      <span
        aria-hidden
        className={cn("flex flex-shrink-0 items-center justify-center border border-white/10 bg-white/[0.04] text-slate-400", box)}
      >
        <Blocks className={size === "md" ? "h-6 w-6" : "h-3.5 w-3.5"} strokeWidth={1.75} />
      </span>
    );
  }
  return (
    <span aria-hidden className={cn("flex flex-shrink-0 items-center justify-center bg-white", box)}>
      <img
        src={tech.logo}
        alt=""
        loading="lazy"
        decoding="async"
        width={size === "md" ? 32 : 16}
        height={size === "md" ? 32 : 16}
        onError={() => setBroken(true)}
        className={cn("object-contain", size === "md" ? "h-8 w-8" : "h-4 w-4")}
      />
    </span>
  );
}

/** Logos with their names underneath, for a stack section. Any number of items wraps cleanly. */
export function TechList({ items, className }: { items: string[] | undefined; className?: string }) {
  const techs = techList(items);
  if (!techs.length) return null;
  return (
    // -ml-5: each 3.5rem tile is centred in a 6rem column, so this lines the
    // first tile up with the heading above it.
    <ul className={cn("-ml-5 flex flex-wrap gap-x-4 gap-y-6", className)}>
      {techs.map((tech) => (
        <li key={tech.name} className="flex w-24 flex-col items-center gap-2 text-center">
          <TechMark tech={tech} />
          <span className="text-sm leading-snug text-slate-300">{tech.name}</span>
        </li>
      ))}
    </ul>
  );
}

/** A small logo and name in a pill, for inline lists. */
export function TechChip({ tech, className }: { tech: Tech; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1.5 pl-1.5 pr-4 text-sm font-medium text-slate-300",
        className
      )}
    >
      <TechMark tech={tech} size="sm" />
      {tech.name}
    </span>
  );
}
