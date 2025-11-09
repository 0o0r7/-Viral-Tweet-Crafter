import React, { useState, useRef, useEffect } from 'react';
import { geminiService } from '../../services/geminiService';
import { fileToBase64 } from '../../utils/fileUtils';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Loader } from '../ui/Loader';
import { Sparkles, Edit3, UploadCloud, ZoomIn, Image as ImageIcon } from 'lucide-react';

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

  const TabButton = ({ tool, icon: Icon, label }: { tool: ImageTool, icon: React.ElementType, label: string }) => (
    <button
      onClick={() => handleTabChange(tool)}
      className={`flex-1 py-3 px-4 text-sm font-medium transition-colors flex items-center justify-center gap-2 border-b-2 ${
        activeTool === tool ? 'border-cyan-400 text-white' : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'
      }`}
    >
      <Icon className="w-5 h-5" /> {label}
    </button>
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-full">
        <Card className="flex flex-col">
            <div className="flex border-b border-white/20 mb-4">
                <TabButton tool="generate" icon={Sparkles} label="Generate" />
                <TabButton tool="analyze" icon={ZoomIn} label="Analyze" />
                <TabButton tool="edit" icon={Edit3} label="Edit" />
            </div>

            <div className="space-y-4 flex-grow flex flex-col">
              {(activeTool === 'analyze' || activeTool === 'edit') && (
                <div 
                  className="mt-1 flex-grow flex justify-center items-center px-6 pt-5 pb-6 border-2 border-white/20 border-dashed rounded-md cursor-pointer hover:bg-white/5 transition-colors"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <div className="space-y-1 text-center">
                    {previewUrl ? (
                      <img src={previewUrl} alt="Preview" className="mx-auto h-32 w-auto rounded-md object-contain" />
                    ) : (
                      <UploadCloud className="mx-auto h-12 w-12 text-gray-500" />
                    )}
                    <div className="flex text-sm text-gray-400">
                      <label htmlFor="file-upload" className="relative cursor-pointer rounded-md font-medium text-cyan-400 hover:text-cyan-300">
                        <span>Upload a file</span>
                        <input id="file-upload" name="file-upload" type="file" className="sr-only" onChange={handleFileChange} accept="image/*" ref={fileInputRef}/>
                      </label>
                      <p className="pl-1">or drag and drop</p>
                    </div>
                    <p className="text-xs text-gray-500">PNG, JPG up to 10MB</p>
                  </div>
                </div>
              )}
              {activeTool !== 'analyze' && (
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={
                      activeTool === 'generate' 
                      ? 'e.g., A vibrant, abstract representation of the Ethereum logo...'
                      : 'e.g., Add a retro filter, make it black and white...'
                  }
                  className="w-full h-24 p-3 glass-input rounded-lg focus:ring-2 focus:ring-cyan-400 focus:outline-none"
                />
              )}
              <Button onClick={handleSubmit} isLoading={isLoading} className="w-full mt-auto">
                {activeTool === 'generate' && <><Sparkles className="mr-2 h-5 w-5" />Generate Image</>}
                {activeTool === 'analyze' && <><ZoomIn className="mr-2 h-5 w-5" />Analyze Image</>}
                {activeTool === 'edit' && <><Edit3 className="mr-2 h-5 w-5" />Edit Image</>}
              </Button>
            </div>
        </Card>
        
        <Card className="flex flex-col items-center justify-center">
             {error && <p className="text-red-400">{error}</p>}

            {isLoading && <Loader text={`Processing your request...`} />}
            
            {!result && !isLoading && !error && (
                 <div className="text-center">
                    <ImageIcon className="mx-auto h-12 w-12 text-gray-500"/>
                    <h3 className="mt-2 text-lg font-medium text-white">Image Results</h3>
                    <p className="mt-1 text-sm text-gray-400">Your generated, edited, or analyzed content will appear here.</p>
                </div>
            )}
            
            {result && !isLoading && (
              <div className="w-full h-full flex flex-col">
                <h3 className="text-xl font-bold mb-4 text-white">Result</h3>
                {isImageResult ? (
                  <div className="flex-grow relative rounded-lg overflow-hidden">
                    <img src={result} alt="Generated result" className="absolute inset-0 w-full h-full object-contain" />
                  </div>
                ) : (
                  <div className="p-4 glass-input rounded-lg text-gray-200 whitespace-pre-wrap flex-grow overflow-y-auto">{result}</div>
                )}
              </div>
            )}
        </Card>
    </div>
  );
};