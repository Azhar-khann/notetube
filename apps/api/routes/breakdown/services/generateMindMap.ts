import { ChatOpenAI } from '@langchain/openai';
import type { VideoBreakdown, ConceptMapData, LLMConceptMapResponse } from '../types';
import { LLMConceptMapSchema } from '../types';

/**
 * Generate hierarchical mind map (called concept map in code)
 *
 * Creates a flexible multi-level hierarchy with no strict limits on depth or breadth.
 * Uses "mind map" terminology in prompts as it's more familiar to the LLM.
 *
 * @param breakdown Source VideoBreakdown data
 * @param videoTitle Video title for context
 * @returns ConceptMapData with hierarchical mind map structure
 */
export async function generateMindMap(
  breakdown: VideoBreakdown,
  videoTitle: string
): Promise<ConceptMapData> {
  const llm = new ChatOpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    model: 'gpt-4.1-mini',
    temperature: 0.3 // Slightly creative for conceptual thinking
  });

  // Prepare topic information
  const topicsInfo = breakdown.topics.map((topic) => ({
    topic: topic.topic,
    description: topic.description,
    chapters: topic.chapters.map((ch) => ch.title)
  }));

  const prompt = `You are an expert at creating mind maps for educational content. Generate a comprehensive hierarchical MIND MAP.

VIDEO: "${videoTitle}"

OVERALL SUMMARY:
${breakdown.overallSummary}

TOPICS:
${JSON.stringify(topicsInfo, null, 2)}

TASK:
Create a comprehensive MIND MAP that shows how all concepts in this video relate to each other.

A mind map is a visual diagram showing hierarchical relationships between ideas.

STRUCTURE GUIDELINES:
- Start with the main topic at the center (root node)
- Branch out to major themes and subtopics
- Include as many levels as needed to capture all important concepts
- NO LIMIT on the number of branches or depth
- Focus on showing clear conceptual connections
- Each node should represent a distinct concept or idea

Each node should have:
- name: Clear, concise label (2-5 words)
- description: Brief explanation (1 sentence, max 90 chars)
- children: Array of child nodes (optional for leaf nodes)

REQUIREMENTS:
- Main node represents the overall video theme
- Create as many levels as needed to represent the content hierarchy
- Don't artificially limit the depth or breadth
- Show how concepts naturally connect and branch
- Leaf nodes represent specific concepts or examples

OUTPUT FORMAT (JSON only):
{
  "mainNode": {
    "name": "Video theme",
    "description": "Brief description",
    "children": [
      {
        "name": "Topic 1",
        "description": "Brief description",
        "children": [
          {
            "name": "Subtopic 1.1",
            "description": "Brief description",
            "children": [...]
          }
        ]
      }
    ]
  }
}`;

  const response = await llm.invoke(prompt);
  const content = response.content.toString().trim();

  // Parse JSON response
  let parsedResponse;
  try {
    const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    let jsonString = jsonMatch ? jsonMatch[1] : content;

    if (!jsonMatch) {
      const firstBrace = jsonString.indexOf('{');
      const lastBrace = jsonString.lastIndexOf('}');

      if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
        jsonString = jsonString.substring(firstBrace, lastBrace + 1);
      }
    }

    jsonString = jsonString.trim();
    parsedResponse = JSON.parse(jsonString);
  } catch (parseError) {
    console.error('Failed to parse mind map response');
    console.error('Response content:', content);
    console.error('Parse error:', parseError);
    throw new Error('Failed to parse mind map');
  }

  const validated = LLMConceptMapSchema.parse(parsedResponse);
  return validated as ConceptMapData;
}
