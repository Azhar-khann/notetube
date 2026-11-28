import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { strictModeViolations, toStrictJsonSchema } from '../lib/strictJsonSchema';
import { STRUCTURED_OUTPUT_SCHEMAS as schemas } from '../lib/llmSchemas';
import { LLMConceptMapSchema } from '../routes/breakdown/types';
import { LLMTopicQuestionsSchema } from '../routes/quiz/types';

describe('LLM schemas are accepted by OpenAI strict structured output', () => {
  for (const [task, schema] of Object.entries(schemas)) {
    it(task, () => {
      expect(strictModeViolations(toStrictJsonSchema(schema!))).toEqual([]);
    });
  }

  it('keeps the recursive mind map as a $ref', () => {
    expect(JSON.stringify(toStrictJsonSchema(LLMConceptMapSchema))).toContain('$ref');
  });

  it('keeps array and number bounds that strict mode supports', () => {
    const question = toStrictJsonSchema(LLMTopicQuestionsSchema).properties.questions.items;
    expect(question.properties.choices).toMatchObject({ minItems: 4, maxItems: 4 });
    expect(question.properties.correctAnswer).toMatchObject({ minimum: 0, maximum: 3 });
  });

  // OpenAI rejected `{}` with 400 "schema must have a 'type' key" (seen with the readings schema's tags).
  it('describes a transformed field by its input type, not as an untyped {}', () => {
    const schema = z.object({ tags: z.array(z.string()).transform((t) => t.slice(0, 5)) });
    const strict = toStrictJsonSchema(schema);
    expect(strict.properties.tags).toMatchObject({ type: 'array', items: { type: 'string' } });
    expect(strictModeViolations(strict)).toEqual([]);
  });

  it('flags schemas without a type', () => {
    expect(strictModeViolations({ type: 'object', properties: { a: {} }, required: ['a'], additionalProperties: false }))
      .toEqual(['#.a: schema must have a "type"']);
  });
});
