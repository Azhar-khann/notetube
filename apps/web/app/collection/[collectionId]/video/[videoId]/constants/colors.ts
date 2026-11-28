/**
 * Topic colors used across breakdown, quiz, and readings
 * Colors are assigned by topic index (0, 1, 2, ...) to maintain consistency
 */
export const TOPIC_COLORS = [
  '#10B981', // Green - Topic 2
  '#3B82F6', // Blue - Topic 1
  '#F59E0B', // Amber - Topic 3
  '#EF4444', // Red - Topic 4
  '#8B5CF6', // Violet - Topic 5
  '#EC4899', // Pink - Topic 6
  '#14B8A6', // Teal - Topic 7
  '#F97316', // Orange - Topic 8
  '#6366F1', // Indigo - Topic 9
  '#84CC16', // Lime - Topic 10
] as const;

/**
 * Get color for a topic by its index
 * If index exceeds available colors, it cycles back to the beginning
 */
export function getTopicColor(index: number): string {
  return TOPIC_COLORS[index % TOPIC_COLORS.length];
}