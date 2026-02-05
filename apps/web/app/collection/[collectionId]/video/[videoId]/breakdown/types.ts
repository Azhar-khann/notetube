export interface Subtopic {
  id: string;
  title: string;
  description: string;
  timestamp: string; // "0:45"
  duration: string; // "3min"
  keyPoints: string[];
  tags: string[];
  details: string;
}

export interface MainTopic {
  name: string;
  description: string;
  duration: number; // in seconds
  subtopics: Subtopic[];
}

export interface KeyTakeaway {
  title: string;
  description: string[];
}

export interface TopicNode {
  name: string;
  description: string;
  children?: TopicNode[];
}

export interface ConceptMapData {
  mainNode: TopicNode;
}

export interface Breakdown {
  title: string;
  videoDuration: number; // in seconds
  overview: string;
  mainTopics: MainTopic[];
  keyTakeaways: KeyTakeaway[];
  conceptMap: ConceptMapData;
}