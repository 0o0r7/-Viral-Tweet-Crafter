
import { HistoryItem } from '../types';

const HISTORY_KEY = 'viralTweetCrafterHistory';

export const getHistory = (): HistoryItem[] => {
  try {
    const items = localStorage.getItem(HISTORY_KEY);
    return items ? JSON.parse(items) : [];
  } catch (error) {
    console.error("Failed to parse history from localStorage", error);
    return [];
  }
};

export const saveHistoryItem = (item: Omit<HistoryItem, 'id' | 'createdAt' | 'type'>) => {
  const history = getHistory();
  const newItem: HistoryItem = {
    ...item,
    id: new Date().toISOString() + Math.random(), // Add random number to avoid collision
    createdAt: new Date().toISOString(),
    type: 'content',
  };
  history.unshift(newItem); // Add to the top
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
};

export const deleteHistoryItem = (id: string) => {
  let history = getHistory();
  history = history.filter(item => item.id !== id);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
};
