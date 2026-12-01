import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "display-2xl",
            "display-xl",
            "display-lg",
            "large-title",
            "title-1",
            "title-2",
            "title-3",
            "headline",
            "body",
            "callout",
            "subhead",
            "footnote",
            "caption",
          ],
        },
      ],
    },
  },
});

/** Merge class names with Tailwind conflict resolution (aware of MindMom type tokens). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
