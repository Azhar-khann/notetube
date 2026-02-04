/**
 * Fix doubled backslashes in LaTeX expressions
 * Converts \\command to \command inside $...$ and $$...$$ delimiters
 *
 * Examples:
 * - "$\\binom{n}{3}$" becomes "$\binom{n}{3}$"
 * - "$$\\sum_{i=1}^{n}$$" becomes "$$\sum_{i=1}^{n}$$"
 *
 * @param text String that may contain LaTeX expressions with doubled backslashes
 * @returns String with single backslashes in LaTeX commands
 */
export function fixLatexBackslashes(text: string): string {
  // First, fix display math ($$...$$) - must come before inline to avoid conflicts
  let fixed = text.replace(/\$\$([^$]+)\$\$/g, (_match, latex) => {
    const fixedLatex = latex.replace(/\\\\/g, '\\');
    return `$$${fixedLatex}$$`;
  });

  // Then, fix inline math ($...$)
  fixed = fixed.replace(/\$([^$]+)\$/g, (_match, latex) => {
    const fixedLatex = latex.replace(/\\\\/g, '\\');
    return `$${fixedLatex}$`;
  });

  return fixed;
}

/**
 * Recursively fix doubled backslashes in all string properties of an object
 *
 * Handles nested structures like:
 * - Strings: directly fixed
 * - Arrays: each element processed recursively
 * - Objects: each property processed recursively
 * - Primitives: returned as-is
 *
 * @param obj Any object, array, or primitive value
 * @returns Same structure with fixed LaTeX in all string values
 */
export function fixLatexBackslashesInObject(obj: any): any {
  // Base case: string - apply fix
  if (typeof obj === 'string') {
    return fixLatexBackslashes(obj);
  }

  // Recursive case: array - map over elements
  if (Array.isArray(obj)) {
    return obj.map(item => fixLatexBackslashesInObject(item));
  }

  // Recursive case: object - process each property
  if (obj !== null && typeof obj === 'object') {
    const fixed: any = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        fixed[key] = fixLatexBackslashesInObject(obj[key]);
      }
    }
    return fixed;
  }

  // Base case: primitive (number, boolean, null, undefined) - return as-is
  return obj;
}
