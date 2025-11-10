
export enum ContentType {
  TWEET = 'Single Tweet',
  SHORT_THREAD = 'Short Thread (2-3 tweets)',
  EDUCATIONAL_THREAD = 'Educational Thread (4+ tweets)',
  MEME = 'Meme/Humor Post',
  ANNOUNCEMENT = 'Project Announcement',
}

export type HistoryItem = (
  {
    id: string;
    type: 'content';
    optimizedContent: string;
    abVariations: { variationA: string; variationB: string } | null;
    createdAt: string;
  } | {
    id: string;
    type: 'image' | 'gif';
    prompt: string;
    url: string;
    createdAt: string;
  }
);
