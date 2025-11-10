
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

type ContentHistoryItemPayload = Omit<Extract<HistoryItem, {type: 'content'}>, 'id' | 'createdAt' | 'type'>;
type VisualHistoryItemPayload = Omit<Extract<HistoryItem, {type: 'image' | 'gif'}>, 'id' | 'createdAt'>;

export function saveHistoryItem(item: ContentHistoryItemPayload): void;
export function saveHistoryItem(item: VisualHistoryItemPayload): void;
export function saveHistoryItem(item: any): void {
    const history = getHistory();
    const isVisual = item.type && (item.type === 'image' || item.type === 'gif');

    const newItem: HistoryItem = {
        ...item,
        id: new Date().toISOString() + Math.random(),
        createdAt: new Date().toISOString(),
        type: isVisual ? item.type : 'content',
    } as HistoryItem;

    history.unshift(newItem);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

export const deleteHistoryItem = (id: string) => {
  let history = getHistory();
  history = history.filter(item => item.id !== id);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
};
