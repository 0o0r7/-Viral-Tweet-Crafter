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
        <Card className="flex flex-col h-full">
            <h2 className="text-2xl font-bold mb-2 text-white">Grounded Search</h2>
            <p className="mb-4 text-gray-300 text-sm">
                Ask questions about recent events or trending topics to get up-to-date answers.
            </p>

            <div className="flex gap-2">
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && !isLoading && handleSearch()}
                    placeholder="e.g., Who won the latest F1 race?"
                    className="flex-grow p-3 glass-input rounded-lg focus:ring-2 focus:ring-cyan-400 focus:outline-none transition-colors"
                />
                <Button onClick={handleSearch} isLoading={isLoading} disabled={!query.trim()}>
                    <SearchIcon className="mr-2 h-5 w-5" />
                    Search
                </Button>
            </div>

            <div className="mt-4 flex-grow overflow-y-auto">
                {error && <p className="text-red-400">{error}</p>}

                {isLoading && <div className="h-full flex items-center justify-center"><Loader text="Searching the web..." /></div>}
                
                {!isLoading && !result && (
                     <div className="text-center h-full flex items-center justify-center">
                        <div>
                            <SearchIcon className="mx-auto h-12 w-12 text-gray-500"/>
                            <h3 className="mt-2 text-lg font-medium text-white">Web Search Results</h3>
                            <p className="mt-1 text-sm text-gray-400">Your grounded search results will appear here.</p>
                        </div>
                     </div>
                )}

                {result && !isLoading && (
                    <div className="mt-4">
                        <h3 className="text-xl font-bold mb-4 text-white">Summary</h3>
                        <div className="p-4 glass-input rounded-lg space-y-4 max-h-96 overflow-y-auto">
                           <div className="prose prose-invert max-w-none prose-sm" dangerouslySetInnerHTML={{ __html: result.summary.replace(/\n/g, '<br />') }} />
                        </div>

                        {result.sources.length > 0 && (
                            <div className="mt-6">
                                <h4 className="text-lg font-semibold mb-3 flex items-center">
                                    <LinkIcon className="h-5 w-5 mr-2 text-cyan-400" />
                                    Sources
                                </h4>
                                <ul className="space-y-2 list-disc list-inside">
                                    {result.sources.map((source, index) => (
                                        <li key={index}>
                                            <a 
                                                href={source.uri} 
                                                target="_blank" 
                                                rel="noopener noreferrer"
                                                className="text-cyan-400 hover:text-cyan-300 hover:underline break-all text-sm"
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
            </div>
        </Card>
    );
};
