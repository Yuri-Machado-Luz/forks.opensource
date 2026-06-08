import * as micromatch from "micromatch";
import { FileNestingPattern } from "./types";

export class NestingEngine {
  constructor(private patterns: FileNestingPattern[]) {}

  public buildNestingMap(fileNames: string[]): Map<string, string[]> {
    const nestingMap = new Map<string, string[]>();
    const claimed = new Set<string>();

    for (const pattern of this.patterns) {
      const parents = fileNames.filter((name) =>
        micromatch.isMatch(name, pattern.parent, { dot: true }),
      );

      for (const parent of parents) {
        const capture = this.extractCapture(parent, pattern.parent);
        const resolvedPatterns = pattern.children.map((cp) =>
          capture !== null ? cp.split("${capture}").join(capture) : cp,
        );

        const children = fileNames.filter(
          (name) =>
            name !== parent &&
            !claimed.has(name) &&
            micromatch.isMatch(name, resolvedPatterns, { dot: true }),
        );

        if (children.length > 0) {
          const existing = nestingMap.get(parent) ?? [];
          nestingMap.set(parent, [...existing, ...children]);
          children.forEach((c) => claimed.add(c));
        }
      }
    }

    return nestingMap;
  }

  // Extracts the * capture from fileName given the parent glob pattern.
  // Returns null if pattern has no wildcard.
  private extractCapture(fileName: string, pattern: string): string | null {
    if (!pattern.includes("*")) return null;

    const regexStr = pattern
      .replace(/[.+^${}()|[\]\\]/g, "\\$&")
      .replace(/\*/g, "(.+?)");

    const match = fileName.match(new RegExp(`^${regexStr}$`));
    return match?.[1] ?? null;
  }
}
