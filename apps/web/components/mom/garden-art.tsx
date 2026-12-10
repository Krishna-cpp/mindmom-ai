import * as React from "react";

const FLOWER_COLORS = ["#d7a99f", "#c39445", "#f4eee6", "#b4553b", "#e7bfad"];
const MAX_BLOOMS = 60;

export function GardenArt({ blooms, label }: { blooms: number; label: string }) {
  const id = React.useId();
  return (
    <svg viewBox="0 0 360 410" role="img" aria-label={label} className="block w-full rounded-2xl">
      <defs>
        <linearGradient id={`${id}-sky`} x2="0" y2="1">
          <stop stopColor="#362924" />
          <stop offset=".62" stopColor="#77534a" />
          <stop offset="1" stopColor="#1e2230" />
        </linearGradient>
        <radialGradient id={`${id}-light`}>
          <stop stopColor="#e7d8c6" stopOpacity=".5" />
          <stop offset="1" stopColor="#d7a99f" stopOpacity="0" />
        </radialGradient>
        <g id={`${id}-flower`}>
          <path d="M0 2C-17-1-16-15-6-13C-8-25 8-29 9-15C20-19 23-4 10 2C7 8 2 8 0 2Z" fill="currentColor" />
          <path d="M0 3Q-6-10-6-13M1 3Q3-10 7-16M4 3Q10-4 14-5" stroke="#6e2a27" opacity=".45" fill="none" strokeWidth="1" />
          <circle cx="2" cy="2" r="2.8" fill="#f4e7c6" />
        </g>
        <g id={`${id}-bell`}>
          <path d="M-11-15C-9-18-5-24 2-21C10-21 13-13 13-3Q11 4 5 0Q1 5-3 1Q-10 4-13-2Z" fill="currentColor" />
          <path d="M-7-14Q-8-4-3 0M5-17Q10-11 7-2" fill="none" stroke="#6e2a27" opacity=".45" />
        </g>
      </defs>
      <rect width="360" height="410" fill={`url(#${id}-sky)`} />
      <ellipse cx="177" cy="140" rx="161" ry="145" fill={`url(#${id}-light)`} />
      <circle cx="177" cy="107" r="40" fill="#f4eee6" opacity=".22" />
      <path d="M0 245Q64 198 153 244T360 226V410H0Z" fill="#555d4e" />
      <path d="M0 298Q108 247 203 297T360 282V410H0Z" fill="#41493d" />
      <path d="M0 349Q107 308 205 352T360 331V410H0Z" fill="#30382d" />
      {Array.from({ length: Math.min(MAX_BLOOMS, blooms) }, (_, index) => {
        const x = 26 + ((index * 119 + 41) % 310);
        const y = 192 + ((index * 37 + 27) % 157);
        const length = Math.min(398 - y, 48 + ((index * 17) % 48));
        const lean = index % 2 ? -13 : 13;
        const scale = .55 + (index % 5) * .09;
        return (
          <g key={index} data-bloom="" transform={`translate(${x} ${y})`} style={{ color: FLOWER_COLORS[index % FLOWER_COLORS.length] }}>
            <path d={`M0 4Q${lean} ${length / 2} ${lean / 2} ${length}`} fill="none" stroke="#a7b997" strokeWidth="1.6" />
            <path d={`M${lean / 2} ${length * .72}q${-lean * 1.7} -4 ${-lean * 2} -18q${lean * 1.7} 0 ${lean * 2} 18Z`} fill="#9aaf90" />
            <path d={`M${lean / 2} ${length * .52}q${lean * 1.3} -2 ${lean * 1.7} -16q${-lean * 1.3} 1 ${-lean * 1.7} 16Z`} fill="#748f79" />
            <use href={`#${id}-${index % 3 === 0 ? "bell" : "flower"}`} transform={`rotate(${lean}) scale(${scale})`} />
          </g>
        );
      })}
      <path d="M0 400Q80 382 155 400T360 388V410H0Z" fill="#1e2230" opacity=".8" />
    </svg>
  );
}
