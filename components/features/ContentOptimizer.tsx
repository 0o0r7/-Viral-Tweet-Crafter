
import React, { useState } from 'react';
import { geminiService } from '../../services/geminiService';
import { ContentType } from '../../types';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Loader } from '../ui/Loader';
import { Wand2, TestTube2, Copy } from 'lucide-react';

export const ContentOptimizer: React.FC = () => {
  const [text, setText] = useState('');
  const [contentType, setContentType] = useState<ContentType>(ContentType.TWEET);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [optimizedContent, setOptimizedContent] = useState('');
  const [abVariations, setAbVariations] = useState<{ variationA: string; variationB: string } | null>(null);
  const [useThinkingMode, setUseThinkingMode] = useState(false);

  const handleOptimize = async () => {
    if (!text.trim()) {
      setError('Please enter some content to optimize.');
      return;
    }
    setIsLoading(true);
    setError('');
    setOptimizedContent('');
    setAbVariations(null);

    try {
      const result = await geminiService.optimizeContent(text, contentType, useThinkingMode);
      setOptimizedContent(result);
      // Automatically generate A/B tests after optimization
      const variations = await geminiService.generateABVariations(result);
      setAbVariations(variations);
    } catch (e: any) {
      setError(`An error occurred: ${e.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (content: string) => {
    navigator.clipboard.writeText(content);
  };

  const ResultCard = ({ title, content }: { title: string, content: string }) => (
    <Card className="mt-4">
      <div className="flex justify-between items-center mb-2">
        <h3 className="text-lg font-semibold text-blue-400">{title}</h3>
        <button onClick={() => copyToClipboard(content)} className="p-2 rounded-full hover:bg-gray-700 transition-colors">
          <Copy className="w-5 h-5 text-gray-400" />
        </button>
      </div>
      <p className="text-gray-300 whitespace-pre-wrap">{content}</p>
    </Card>
  );

  return (
    <Card>
      <h2 className="text-2xl font-bold mb-4 text-white">Optimize Your Content</h2>
      <p className="mb-6 text-gray-400">
        Enter your raw tweet or thread idea, select a content type, and let our AI rewrite it for maximum engagement and viral spread.
      </p>

      <div className="space-y-4">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="What's your next viral tweet idea?"
          className="w-full h-32 p-3 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors"
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <select
            value={contentType}
            onChange={(e) => setContentType(e.target.value as ContentType)}
            className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
          >
            {Object.values(ContentType).map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
          <div className="flex items-center justify-center bg-gray-700 border border-gray-600 rounded-lg p-3">
              <input 
                  type="checkbox" 
                  id="thinking-mode"
                  checked={useThinkingMode}
                  onChange={(e) => setUseThinkingMode(e.target.checked)}
                  className="w-4 h-4 text-blue-600 bg-gray-800 border-gray-500 rounded focus:ring-blue-500"
              />
              <label htmlFor="thinking-mode" className="ml-2 text-sm font-medium text-gray-300">
                  Enable Thinking Mode (For complex topics)
              </label>
          </div>
        </div>

        <Button onClick={handleOptimize} isLoading={isLoading} disabled={!text.trim()} className="w-full">
          <Wand2 className="mr-2 h-5 w-5" />
          Optimize Content
        </Button>
      </div>

      {error && <p className="mt-4 text-red-500">{error}</p>}
      
      {isLoading && <div className="mt-6"><Loader text="Crafting viral content..." /></div>}

      {optimizedContent && !isLoading && (
        <div className="mt-8">
          <h2 className="text-xl font-bold mb-2 flex items-center"><Wand2 className="mr-2 text-green-400"/> Optimized Version</h2>
          <ResultCard title="Main Suggestion" content={optimizedContent} />

          {abVariations && (
            <div className="mt-6">
               <h2 className="text-xl font-bold mb-2 flex items-center"><TestTube2 className="mr-2 text-purple-400"/> A/B Test Variations</h2>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <ResultCard title="Variation A (Direct)" content={abVariations.variationA} />
                  <ResultCard title="Variation B (Inquisitive)" content={abVariations.variationB} />
               </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
};
