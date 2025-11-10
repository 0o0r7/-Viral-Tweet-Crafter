import React, { useState, useEffect } from 'react';
import { getHistory, deleteHistoryItem } from '../../utils/historyUtils';
import { HistoryItem } from '../../types';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Trash2, Download, Maximize } from 'lucide-react';

export const Gallery: React.FC = () => {
    const [visualHistory, setVisualHistory] = useState<Extract<HistoryItem, { type: 'image' | 'gif' }>[]>([]);
    const [selectedItem, setSelectedItem] = useState<Extract<HistoryItem, { type: 'image' | 'gif' }> | null>(null);

    useEffect(() => {
        const allHistory = getHistory();
        const visualItems = allHistory.filter(
            (item): item is Extract<HistoryItem, { type: 'image' | 'gif' }> => item.type === 'image' || item.type === 'gif'
        );
        setVisualHistory(visualItems);
    }, []);

    const handleDelete = (id: string) => {
        deleteHistoryItem(id);
        setVisualHistory(visualHistory.filter(item => item.id !== id));
    };

    const handleDownload = (item: Extract<HistoryItem, { type: 'image' | 'gif' }>) => {
        const link = document.createElement('a');
        link.href = item.url;
        link.download = `${item.type}_${item.id}.${item.type === 'gif' ? 'mp4' : 'jpeg'}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="h-full">
            <h2 className="text-2xl font-bold mb-4 text-white">Visual History Gallery</h2>
            {visualHistory.length === 0 ? (
                <Card className="flex items-center justify-center h-48">
                    <p className="text-gray-400">Your generated images and GIFs will appear here.</p>
                </Card>
            ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {visualHistory.map((item) => (
                        <Card key={item.id} className="p-0 overflow-hidden group relative aspect-square">
                            {item.type === 'image' ? (
                                <img src={item.url} alt={item.prompt} className="w-full h-full object-cover" />
                            ) : (
                                <video src={item.url} loop muted autoPlay playsInline className="w-full h-full object-cover" />
                            )}
                            <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-3">
                                <p className="text-xs text-gray-200 line-clamp-3">{item.prompt}</p>
                                <div className="flex justify-end gap-2">
                                    <Button size="icon" variant="secondary" onClick={() => setSelectedItem(item)}><Maximize className="w-4 h-4" /></Button>
                                    <Button size="icon" variant="secondary" onClick={() => handleDownload(item)}><Download className="w-4 h-4" /></Button>
                                    <Button size="icon" variant="danger" onClick={() => handleDelete(item.id)}><Trash2 className="w-4 h-4" /></Button>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}
            {selectedItem && (
                <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center" onClick={() => setSelectedItem(null)}>
                    <div className="relative max-w-4xl max-h-[90vh] p-4" onClick={(e) => e.stopPropagation()}>
                         {selectedItem.type === 'image' ? (
                            <img src={selectedItem.url} alt={selectedItem.prompt} className="w-auto h-auto max-w-full max-h-full object-contain rounded-lg" />
                        ) : (
                            <video src={selectedItem.url} controls loop muted autoPlay playsInline className="w-auto h-auto max-w-full max-h-full object-contain rounded-lg" />
                        )}
                        <p className="text-center text-sm mt-2 text-gray-300">{selectedItem.prompt}</p>
                    </div>
                </div>
            )}
        </div>
    );
};
