import { describe, expect, it } from 'vitest';
import { repairLatex, repairLatexInObject } from '../shared/utils/fixLatexBackslashes';

describe('repairLatex', () => {
  it('restores commands swallowed by JSON escapes', () => {
    expect(repairLatex('$\frac{1}{2}$')).toBe('$\\frac{1}{2}$');       // form feed
    expect(repairLatex('$a \times b$')).toBe('$a \\times b$');          // tab
    expect(repairLatex('$\beta$')).toBe('$\\beta$');                    // backspace
    expect(repairLatex('$\rho$')).toBe('$\\rho$');                      // carriage return
    expect(repairLatex('$\nabla f \neq 0$')).toBe('$\\nabla f \\neq 0$'); // newline before known commands
  });

  it('leaves real line breaks in Markdown alone', () => {
    expect(repairLatex('First line\nsecond line')).toBe('First line\nsecond line');
    expect(repairLatex('Costs $5 per month\nusually, or $50 a year')).toBe('Costs $5 per month\nusually, or $50 a year');
  });

  it('collapses doubled backslashes inside math', () => {
    expect(repairLatex('$\\\\binom{n}{3}$')).toBe('$\\binom{n}{3}$');
  });

  it('leaves tab-indented code outside math unchanged', () => {
    const go = '```go\nfunc main() {\n\tfmt.Println("hello")\n\tif ok {\n\t\treturn\n\t}\n}\n```';
    expect(repairLatex(go)).toBe(go);
  });

  it('keeps \\\\ row breaks in a pmatrix', () => {
    const display = '$$\\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}$$';
    const inline = '$\\begin{pmatrix} a & b \\\\\nc & d \\end{pmatrix}$';
    expect(repairLatex(display)).toBe(display);
    expect(repairLatex(inline)).toBe(inline);
    // "\begin" written as a JSON escape arrives as a backspace + "egin"
    expect(repairLatex('$$\x08egin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}$$')).toBe(display);
  });

  it('walks nested objects and arrays', () => {
    expect(repairLatexInObject({ a: ['$\frac{a}{b}$'], b: { c: 1 } })).toEqual({ a: ['$\\frac{a}{b}$'], b: { c: 1 } });
  });
});
