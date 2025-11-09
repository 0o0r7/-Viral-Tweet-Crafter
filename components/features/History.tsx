import React, { useState, useEffect, useCallback } from 'react';
import { getHistory, deleteHistoryItem } from '../../utils/historyUtils';
import { HistoryItem as HistoryItemType } from '../../types';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Trash2, Copy } from 'lucide-react';

const HistoryItem: React.FC<{ item: HistoryItemType; onDelete: (id: string) => void; }> = ({ item, onDelete }) => {
    
    const copyToClipboard = (content: string) => {
        navigator.clipboard.writeText(content);
    };

    return (
        <div className="glass-card p-4">
            <div className="flex justify-between items-start mb-3">
                <p className="text-xs text-gray-400">
                    Saved on {new Date(item.createdAt).toLocaleString()}
                </p>
                <Button variant="danger" onClick={() => onDelete(item.id)} className="p-0 h-8 w-8 !rounded-full">
                    <Trash2 className="h-4 w-4" />
                </Button>
            </div>
            <div className="space-y-4">
                <div>
                    <div className="flex justify-between items-center mb-1">
                        <h4 className="font-semibold text-cyan-300">Main Suggestion</h4>
                        <button onClick={() => copyToClipboard(item.optimizedContent)} className="p-2 rounded-full hover:bg-white/10 transition-colors">
                            <Copy className="w-4 h-4 text-gray-300" />
                        </button>
                    </div>
                    <p className="text-gray-200 whitespace-pre-wrap glass-input p-3 rounded-md text-sm">{item.optimizedContent}</p>
                </div>
                {item.abVariations && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                             <div className="flex justify-between items-center mb-1">
                                <h4 className="font-semibold text-purple-400">Variation A</h4>
                                <button onClick={() => copyToClipboard(item.abVariations!.variationA)} className="p-2 rounded-full hover:bg-white/10 transition-colors">
                                    <Copy className="w-4 h-4 text-gray-300" />
                                </button>
                            </div>
                            <p className="text-gray-200 whitespace-pre-wrap glass-input p-3 rounded-md text-sm">{item.abVariations.variationA}</p>
                        </div>
                        <div>
                            <div className="flex justify-between items-center mb-1">
                                <h4 className="font-semibold text-purple-400">Variation B</h4>
                                <button onClick={() => copyToClipboard(item.abVariations!.variationB)} className="p-2 rounded-full hover:bg-white/10 transition-colors">
                                    <Copy className="w-4 h-4 text-gray-300" />
                                </button>
                            </div>
                            <p className="text-gray-200 whitespace-pre-wrap glass-input p-3 rounded-md text-sm">{item.abVariations.variationB}</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};


export const History: React.FC = () => {
    const [history, setHistory] = useState<HistoryItemType[]>([]);

    useEffect(() => {
        setHistory(getHistory());
    }, []);

    const handleDelete = useCallback((id: string) => {
        if (window.confirm('Are you sure you want to delete this item?')) {
            deleteHistoryItem(id);
            setHistory(getHistory());
        }
    }, []);

    if (history.length === 0) {
        return (
            <Card>
                <div className="text-center py-12">
                    <h2 className="text-xl font-semibold text-white">No Saved History</h2>
                    <p className="text-gray-400 mt-2">Your saved content optimizations will appear here.</p>
                </div>
            </Card>
        );
    }
    
    return (
        <div>
             <h2 className="text-2xl font-bold mb-4 text-white">Saved Creations</h2>
             <div className="space-y-4">
                {history.map(item => (
                    <HistoryItem key={item.id} item={item} onDelete={handleDelete} />
                ))}
            </div>
        </div>
    );
};
