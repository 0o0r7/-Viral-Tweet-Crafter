
import React, { useState } from 'react';
import { geminiService } from '../../services/geminiService';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Loader } from '../ui/Loader';
import { Search as SearchIcon, Link as LinkIcon } from 'lucide-react';

interface Source {
    uri: string;
    title: string;
}

export const Search: React.FC = () => {
    const [query, setQuery] = useState('');
    const [result, setResult] = useState<{ summary: string; sources: Source[] } | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSearch = async () => {
        if (!query.trim()) {
            setError('Please enter a search query.');
            return;
        }
        setIsLoading(true);
        setError('');
        setResult(null);

        try {
            const searchResult = await geminiService.search(query);
            setResult(searchResult);
        } catch (e: any) {
            setError(`An error occurred: ${e.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Card>
            <h2 className="text-2xl font-bold mb-4 text-white">Grounded Search</h2>
            <p className="mb-6 text-gray-400">
                Ask questions about recent events or trending topics to get up-to-date answers grounded in Google Search results.
            </p>

            <div className="flex gap-2">
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && !isLoading && handleSearch()}
                    placeholder="e.g., Who won the latest F1 race?"
                    className="flex-grow p-3 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors"
                />
                <Button onClick={handleSearch} isLoading={isLoading} disabled={!query.trim()}>
                    <SearchIcon className="mr-2 h-5 w-5" />
                    Search
                </Button>
            </div>

            {error && <p className="mt-4 text-red-500">{error}</p>}

            {isLoading && <div className="mt-6"><Loader text="Searching the web..." /></div>}

            {result && !isLoading && (
                <div className="mt-8">
                    <h3 className="text-xl font-bold mb-4 text-white">Summary</h3>
                    <div className="p-4 bg-gray-800 border border-gray-700 rounded-lg space-y-4">
                       <div className="prose prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: result.summary.replace(/\n/g, '<br />') }} />
                    </div>

                    {result.sources.length > 0 && (
                        <div className="mt-6">
                            <h4 className="text-lg font-semibold mb-3 flex items-center">
                                <LinkIcon className="h-5 w-5 mr-2 text-blue-400" />
                                Sources
                            </h4>
                            <ul className="space-y-2 list-disc list-inside">
                                {result.sources.map((source, index) => (
                                    <li key={index}>
                                        <a 
                                            href={source.uri} 
                                            target="_blank" 
                                            rel="noopener noreferrer"
                                            className="text-blue-400 hover:text-blue-500 hover:underline break-all"
                                        >
                                            {source.title || source.uri}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            )}
        </Card>
    );
};
