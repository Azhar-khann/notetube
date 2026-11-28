import { z } from 'zod';

/**
 * Convert a Zod schema into a JSON Schema that OpenAI's strict structured
 * output accepts (https://platform.openai.com/docs/guides/structured-outputs):
 *
 * - every object lists all of its properties as required and sets
 *   `additionalProperties: false`; optional properties become nullable
 * - keywords strict mode doesn't support (string length limits, most
 *   `format`s, defaults) are removed
 *
 * Removed constraints are still enforced afterwards: callers validate the reply
 * with the original Zod schema.
 */
const SUPPORTED_FORMATS = new Set(['date-time', 'time', 'date', 'duration', 'email', 'hostname', 'ipv4', 'ipv6', 'uuid']);
const DROP_KEYS = ['$schema', '$id', 'default', 'minLength', 'maxLength', 'examples'];

type JSONSchema = Record<string, any>;

function sanitize(node: JSONSchema): JSONSchema {
  if (!node || typeof node !== 'object' || Array.isArray(node)) return node;
  const out: JSONSchema = { ...node };

  for (const key of DROP_KEYS) delete out[key];
  if (out.format && !SUPPORTED_FORMATS.has(out.format)) delete out.format;

  if (out.properties) {
    const originallyRequired = new Set<string>(out.required ?? []);
    const properties: JSONSchema = {};
    for (const [key, value] of Object.entries(out.properties as JSONSchema)) {
      const clean = sanitize(value);
      properties[key] = originallyRequired.has(key) ? clean : { anyOf: [clean, { type: 'null' }] };
    }
    out.properties = properties;
    out.required = Object.keys(properties);
    out.additionalProperties = false;
  }
  if (out.items) out.items = sanitize(out.items);
  for (const key of ['anyOf', 'oneOf', 'allOf'] as const) {
    if (Array.isArray(out[key])) out[key] = out[key].map(sanitize);
  }
  if (out.oneOf) { out.anyOf = out.oneOf; delete out.oneOf; } // strict mode supports anyOf only
  for (const key of ['$defs', 'definitions'] as const) {
    if (out[key]) out[key] = Object.fromEntries(Object.entries(out[key] as JSONSchema).map(([k, v]) => [k, sanitize(v)]));
  }
  return out;
}

export function toStrictJsonSchema(schema: z.ZodType): JSONSchema {
  // The model writes the value that Zod then parses, so describe Zod's *input*.
  // In 'output' mode a .transform() has no representable type and becomes `{}`,
  // which OpenAI rejects ("schema must have a 'type' key").
  return sanitize(z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' }) as JSONSchema);
}

/**
 * Return a list of strict-mode violations (empty = compatible). Used by tests to
 * guarantee every LLM schema in the codebase can be sent to OpenAI.
 */
export function strictModeViolations(node: JSONSchema, path = '#'): string[] {
  if (!node || typeof node !== 'object') return [];
  const problems: string[] = [];
  for (const key of DROP_KEYS) if (key in node && key !== '$schema') problems.push(`${path}: unsupported keyword "${key}"`);
  if (node.format && !SUPPORTED_FORMATS.has(node.format)) problems.push(`${path}: unsupported format "${node.format}"`);
  if (node.oneOf) problems.push(`${path}: oneOf is not supported`);
  if (!('type' in node) && !node.$ref && !node.anyOf && !node.allOf && !('enum' in node) && !('const' in node) && !node.$defs && !node.definitions) {
    problems.push(`${path}: schema must have a "type"`);
  }
  if (node.properties) {
    if (node.additionalProperties !== false) problems.push(`${path}: additionalProperties must be false`);
    const required = new Set(node.required ?? []);
    for (const key of Object.keys(node.properties)) {
      if (!required.has(key)) problems.push(`${path}.${key}: must be required`);
      problems.push(...strictModeViolations(node.properties[key], `${path}.${key}`));
    }
  } else if (node.type === 'object' && node.additionalProperties !== false && !node.$ref) {
    problems.push(`${path}: free-form objects are not supported`);
  }
  if (node.items) problems.push(...strictModeViolations(node.items, `${path}[]`));
  for (const key of ['anyOf', 'allOf'] as const) (node[key] ?? []).forEach((s: JSONSchema, i: number) => problems.push(...strictModeViolations(s, `${path}.${key}[${i}]`)));
  for (const key of ['$defs', 'definitions'] as const) for (const [k, v] of Object.entries(node[key] ?? {})) problems.push(...strictModeViolations(v as JSONSchema, `${path}/${key}/${k}`));
  return problems;
}
