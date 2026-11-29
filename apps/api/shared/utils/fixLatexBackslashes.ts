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
 * - "$a \\ b$" stays as is: a doubled backslash that isn't followed by a letter
 *   is a LaTeX row break (matrices, aligned equations)
 *
 * @param text String that may contain LaTeX expressions with doubled backslashes
 * @returns String with single backslashes in LaTeX commands
 */
export function fixLatexBackslashes(text: string): string {
  // First, fix display math ($$...$$) - must come before inline to avoid conflicts
  let fixed = text.replace(/\$\$([^$]+)\$\$/g, (_match, latex) => {
    const fixedLatex = latex.replace(/\\\\(?=[A-Za-z])/g, '\\');
    return `$$${fixedLatex}$$`;
  });

  // Then, fix inline math ($...$)
  fixed = fixed.replace(/\$([^$]+)\$/g, (_match, latex) => {
    const fixedLatex = latex.replace(/\\\\(?=[A-Za-z])/g, '\\');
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

/**
 * Undo JSON escape collisions in LaTeX.
 *
 * With structured output the model writes JSON itself, and a LaTeX command with
 * a single backslash is a *valid* JSON escape: "\frac" decodes to a form feed
 * followed by "rac", "\times" to a tab + "imes", "\nabla" to a newline + "abla".
 * This turns those control characters back into backslash commands, then
 * collapses doubled backslashes inside $...$ (see fixLatexBackslashes).
 *
 * Form feed, backspace and vertical tab never appear in our content, so they are
 * always restored. Tab and carriage return are restored only inside math and
 * only when directly followed by a letter, so tab-indented code survives.
 * Newlines are restored only inside math and only before known LaTeX commands,
 * because real line breaks are common in Markdown.
 */
const NEWLINE_COMMANDS = 'abla|eq|e|u|ot|otin|ewline|i|eg|exists|leq|geq|mid|parallel|subset|subseteq|supset|prec|succ|sim|cong|leftarrow|rightarrow|Leftarrow|Rightarrow|ormalsize';

export function repairLatex(text: string): string {
  let repaired = text
    .replace(/\f/g, '\\f')
    .replace(/\x08/g, '\\b')
    .replace(/\v/g, '\\v');

  const newlineCommand = new RegExp(`\\n(?=(?:${NEWLINE_COMMANDS})(?![A-Za-z]))`, 'g');
  const fixMath = (math: string) =>
    math
      .replace(/\t(?=[A-Za-z])/g, '\\t')
      .replace(/\r(?=[A-Za-z])/g, '\\r')
      .replace(newlineCommand, '\\n');
  repaired = repaired
    .replace(/\$\$([^$]+)\$\$/g, (_m, math) => `$$${fixMath(math)}$$`)
    .replace(/\$((?:[^$\n]|\n(?=[A-Za-z]))+)\$/g, (_m, math) => `$${fixMath(math)}$`);

  return fixLatexBackslashes(repaired);
}

/** Apply repairLatex to every string in a JSON-like value. */
export function repairLatexInObject<T>(value: T): T {
  if (typeof value === 'string') return repairLatex(value) as T;
  if (Array.isArray(value)) return value.map(repairLatexInObject) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, repairLatexInObject(v)])) as T;
  }
  return value;
}
