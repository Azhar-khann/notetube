/**
 * Escape backslashes in LaTeX expressions for JSON parsing
 * Converts \command to \\command inside $...$ and $$...$$ delimiters
 * This must be called BEFORE JSON.parse() to handle LaTeX in LLM responses
 *
 * Examples:
 * - "$\frac{1}{2}$" becomes "$\\frac{1}{2}$" (valid for JSON.parse)
 * - "$$\sum_{i=1}^{n}$$" becomes "$$\\sum_{i=1}^{n}$$"
 *
 * Unlike the blanket replace(/\\/g, '\\\\'), this preserves valid JSON escapes
 * like \" (escaped quotes) that appear outside LaTeX delimiters.
 *
 * @param jsonString Raw JSON string that may contain unescaped LaTeX
 * @returns String with escaped backslashes in LaTeX, safe for JSON.parse
 */
export function escapeLatexForJson(jsonString: string): string {
  // First, escape display math ($$...$$) - must come before inline to avoid conflicts
  let escaped = jsonString.replace(/\$\$([^$]+)\$\$/g, (_match, latex) => {
    return `$$${latex.replace(/\\/g, '\\\\')}$$`;
  });

  // Then, escape inline math ($...$)
  escaped = escaped.replace(/\$([^$]+)\$/g, (_match, latex) => {
    return `$${latex.replace(/\\/g, '\\\\')}$`;
  });

  return escaped;
}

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
