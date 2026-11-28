import { generateStructured } from '../../../lib/llm';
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

  const validated = await generateStructured('mindMap', LLMConceptMapSchema, prompt, { name: 'concept_map' });
  return validated as ConceptMapData;
}
