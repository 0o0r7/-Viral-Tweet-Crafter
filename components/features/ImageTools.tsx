
import React, { useState, useRef, useEffect } from 'react';
import { geminiService } from '../../services/geminiService';
import { fileToBase64 } from '../../utils/fileUtils';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Loader } from '../ui/Loader';
import { Sparkles, Edit3, UploadCloud, ZoomIn } from 'lucide-react';

type ImageTool = 'generate' | 'analyze' | 'edit';

interface ImageToolsProps {
  initialPrompt?: string;
  onPromptUsed?: () => void;
}

export const ImageTools: React.FC<ImageToolsProps> = ({ initialPrompt, onPromptUsed }) => {
  const [activeTool, setActiveTool] = useState<ImageTool>('generate');
  const [prompt, setPrompt] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialPrompt) {
      setActiveTool('generate');
      setPrompt(initialPrompt);
      onPromptUsed?.();
    }
  }, [initialPrompt, onPromptUsed]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const resetState = () => {
    setPrompt('');
    setImageFile(null);
    setPreviewUrl(null);
    setResult('');
    setError('');
    if (fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  };
  
  const handleTabChange = (tool: ImageTool) => {
    setActiveTool(tool);
    resetState();
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    setResult('');
    setError('');

    try {
      if (activeTool === 'generate') {
        if (!prompt) { setError('Please enter a prompt.'); return; }
        const imageUrl = await geminiService.generateImage(prompt);
        setResult(imageUrl);
      } else if (activeTool === 'analyze') {
        if (!imageFile) { setError('Please upload an image.'); return; }
        const base64 = await fileToBase64(imageFile);
        const analysis = await geminiService.analyzeImage(base64, imageFile.type);
        setResult(analysis);
      } else if (activeTool === 'edit') {
        if (!imageFile || !prompt) { setError('Please upload an image and enter an edit prompt.'); return; }
        const base64 = await fileToBase64(imageFile);
        const editedImageUrl = await geminiService.editImage(base64, imageFile.type, prompt);
        setResult(editedImageUrl);
      }
    } catch (e: any) {
      setError(`An error occurred: ${e.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const isImageResult = activeTool === 'generate' || activeTool === 'edit';

  const renderInputArea = () => {
    const needsUpload = activeTool === 'analyze' || activeTool === 'edit';
    const needsPrompt = activeTool !== 'analyze';

    return (
      <div className="space-y-4">
        {needsUpload && (
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Upload Image</label>
            <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-600 border-dashed rounded-md">
              <div className="space-y-1 text-center">
                {previewUrl ? (
                   <img src={previewUrl} alt="Preview" className="mx-auto h-32 w-auto rounded-md" />
                ) : (
                  <UploadCloud className="mx-auto h-12 w-12 text-gray-500" />
                )}
                <div className="flex text-sm text-gray-400">
                  <label htmlFor="file-upload" className="relative cursor-pointer bg-gray-800 rounded-md font-medium text-blue-400 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-offset-gray-900 focus-within:ring-blue-500">
                    <span>Upload a file</span>
                    <input id="file-upload" name="file-upload" type="file" className="sr-only" onChange={handleFileChange} accept="image/*" ref={fileInputRef}/>
                  </label>
                  <p className="pl-1">or drag and drop</p>
                </div>
                <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</p>
              </div>
            </div>
          </div>
        )}
        {needsPrompt && (
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={
                activeTool === 'generate' 
                ? 'e.g., A vibrant, abstract representation of the Ethereum logo...'
                : 'e.g., Add a retro filter, make it black and white...'
            }
            className="w-full h-24 p-3 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
        )}
        <Button onClick={handleSubmit} isLoading={isLoading} className="w-full">
          {activeTool === 'generate' && <><Sparkles className="mr-2 h-5 w-5" />Generate Image</>}
          {activeTool === 'analyze' && <><ZoomIn className="mr-2 h-5 w-5" />Analyze Image</>}
          {activeTool === 'edit' && <><Edit3 className="mr-2 h-5 w-5" />Edit Image</>}
        </Button>
      </div>
    );
  };

  const TabButton = ({ tool, icon: Icon, label }: { tool: ImageTool, icon: React.ElementType, label: string }) => (
    <button
      onClick={() => handleTabChange(tool)}
      className={`flex-1 py-2 px-4 text-sm font-medium rounded-t-lg transition-colors flex items-center justify-center gap-2 ${
        activeTool === tool ? 'bg-gray-800 border-b-2 border-blue-500 text-white' : 'text-gray-400 hover:bg-gray-700'
      }`}
    >
      <Icon className="w-5 h-5" /> {label}
    </button>
  );

  return (
    <Card>
       <div className="flex border-b border-gray-700 mb-6">
            <TabButton tool="generate" icon={Sparkles} label="Generate" />
            <TabButton tool="analyze" icon={ZoomIn} label="Analyze" />
            <TabButton tool="edit" icon={Edit3} label="Edit" />
        </div>
      
      {renderInputArea()}

      {error && <p className="mt-4 text-red-500">{error}</p>}

      {isLoading && <div className="mt-6"><Loader text={`Processing your request...`} /></div>}
      
      {result && !isLoading && (
        <div className="mt-6">
          <h3 className="text-xl font-bold mb-4 text-white">Result</h3>
          {isImageResult ? (
            <img src={result} alt="Generated result" className="rounded-lg w-full max-w-lg mx-auto" />
          ) : (
            <p className="p-4 bg-gray-700 rounded-lg text-gray-300 whitespace-pre-wrap">{result}</p>
          )}
        </div>
      )}
    </Card>
  );
};
