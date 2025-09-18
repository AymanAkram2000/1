import React, { useState, useCallback } from 'react';
import { ImageUploader } from './components/ImageUploader';
import { GeneratedImageDisplay } from './components/GeneratedImageDisplay';
import { HistoryDisplay } from './components/HistoryDisplay';
import { SparklesIcon } from './components/icons/SparklesIcon';
import { Switch } from './components/Switch';
import { generateStyledImage, editStyledImage } from './services/geminiService';
import { UploadedImage, BackgroundInput, StyleInput, Framing, AspectRatio, GeneratedResult } from './types';

// Helper to generate unique IDs for list items
const uniqueId = () => Date.now() + Math.random();

const App: React.FC = () => {
  const [modelImage, setModelImage] = useState<UploadedImage | null>(null);
  const [products, setProducts] = useState<{ id: number; image: UploadedImage | null }[]>([
    { id: uniqueId(), image: null },
  ]);
  
  // State for Background
  const [backgroundInputMode, setBackgroundInputMode] = useState<'text' | 'image'>('text');
  const [backgroundDesc, setBackgroundDesc] = useState<string>('A modern rooftop cafe in Cairo overlooking the Nile during the day');
  const [backgroundImage, setBackgroundImage] = useState<UploadedImage | null>(null);

  // State for Style
  const [styleInputMode, setStyleInputMode] = useState<'text' | 'image'>('text');
  const [styleDesc, setStyleDesc] = useState<string>('bright, natural daylight, photorealistic');
  const [styleImage, setStyleImage] = useState<UploadedImage | null>(null);

  // State for Output Settings
  const [framing, setFraming] = useState<Framing>('full-body');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  
  const [generationHistory, setGenerationHistory] = useState<GeneratedResult[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isEditLoading, setIsEditLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [editPrompt, setEditPrompt] = useState<string>('');

  const currentResult = generationHistory.length > 0 ? generationHistory[0] : null;

  const handleAddProduct = () => {
    setProducts(prev => [...prev, { id: uniqueId(), image: null }]);
  };

  const handleRemoveProduct = (idToRemove: number) => {
    setProducts(prev => prev.filter(p => p.id !== idToRemove));
  };

  const handleProductImageUpload = (idToUpdate: number, image: UploadedImage | null) => {
    setProducts(prev => prev.map(p => (p.id === idToUpdate ? { ...p, image } : p)));
  };

  const handleGenerate = useCallback(async () => {
    if (!modelImage) {
      setError('Please upload a model image to begin.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setIsEditing(false);

    const productImages = products
      .map(p => p.image)
      .filter((img): img is UploadedImage => img !== null);

    const backgroundInput: BackgroundInput = backgroundInputMode === 'image'
      ? { type: 'image', value: backgroundImage }
      : { type: 'text', value: backgroundDesc };
    
    const styleInput: StyleInput = styleInputMode === 'image'
      ? { type: 'image', value: styleImage }
      : { type: 'text', value: styleDesc };

    try {
      const result = await generateStyledImage(
        modelImage,
        productImages,
        backgroundInput,
        styleInput,
        framing,
        aspectRatio
      );
      setGenerationHistory(prev => [result, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, [modelImage, products, backgroundDesc, styleDesc, backgroundImage, styleImage, backgroundInputMode, styleInputMode, framing, aspectRatio]);

  const handleEditToggle = () => {
    setIsEditing(prev => !prev);
    setError(null);
  };

  const handleEditSubmit = useCallback(async () => {
    if (!editPrompt.trim() || !currentResult?.imageUrl) {
        setError("Please enter a description for your edit.");
        return;
    }

    setIsEditLoading(true);
    setError(null);

    try {
        const imageUrl = currentResult.imageUrl;
        const imageToEdit: UploadedImage = {
            base64: imageUrl.split(',')[1],
            mimeType: imageUrl.substring(imageUrl.indexOf(':') + 1, imageUrl.indexOf(';')),
        };
        const result = await editStyledImage(imageToEdit, editPrompt);
        setGenerationHistory(prev => [result, ...prev]);
        setIsEditing(false);
        setEditPrompt('');
    } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred during edit.');
    } finally {
        setIsEditLoading(false);
    }
  }, [editPrompt, currentResult]);

  const handleSelectFromHistory = (resultToSelect: GeneratedResult) => {
      if (isLoading || isEditLoading) return;

      setGenerationHistory(prev => {
          const otherItems = prev.filter(item => item.imageUrl !== resultToSelect.imageUrl);
          return [resultToSelect, ...otherItems];
      });
      setIsEditing(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-800">
      <header className="bg-white border-b border-gray-200 p-4">
        <div className="container mx-auto flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Virtual Stylist AI</h1>
          <a href="https://ai.google.dev/" target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary-600 hover:text-primary-800 transition-colors">
            Powered by Gemini
          </a>
        </div>
      </header>

      <main className="container mx-auto p-4 md:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Controls Panel */}
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col gap-6">
            <h2 className="text-xl font-semibold text-gray-900">Create Your Scene</h2>
            
            {/* Step 1: Model */}
            <div className="space-y-3">
              <label className="font-semibold text-gray-700 block">1. The Model</label>
              <ImageUploader label="Upload Model Image" onImageUpload={setModelImage} />
            </div>

            {/* Step 2: Products */}
            <div className="space-y-3">
               <div className="flex items-center justify-between">
                <label className="font-semibold text-gray-700">2. Clothes</label>
                <button
                  onClick={handleAddProduct}
                  className="bg-primary-100 text-primary-700 hover:bg-primary-200 rounded-full w-8 h-8 flex items-center justify-center font-bold text-xl transition-colors"
                  aria-label="Add another item"
                >
                  +
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {products.map((product, index) => (
                  <div key={product.id} className="relative group">
                    <ImageUploader
                      label={`Item #${index + 1}`}
                      onImageUpload={(image) => handleProductImageUpload(product.id, image)}
                    />
                    {products.length > 1 && (
                      <button
                        onClick={() => handleRemoveProduct(product.id)}
                        className="absolute -top-2 -right-2 z-10 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold hover:bg-red-600 transition-all opacity-0 group-hover:opacity-100"
                        aria-label="Remove item"
                      >
                        &#x2715;
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Step 3: Background */}
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <label htmlFor="background-desc" className="font-semibold text-gray-700 block">3. The Background <span className="text-gray-500 font-normal">(Optional)</span></label>
                    <Switch label="Use Image" checked={backgroundInputMode === 'image'} onChange={(isChecked) => setBackgroundInputMode(isChecked ? 'image' : 'text')} />
                </div>
              {backgroundInputMode === 'text' ? (
                <textarea
                    id="background-desc"
                    value={backgroundDesc}
                    onChange={(e) => setBackgroundDesc(e.target.value)}
                    placeholder="e.g., A bustling street in Tokyo at night"
                    className="w-full p-3 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-shadow duration-200"
                    rows={3}
                />
              ) : (
                <ImageUploader label="Upload Background Image" onImageUpload={setBackgroundImage} />
              )}
            </div>

            {/* Step 4: Style */}
             <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <label htmlFor="style-desc" className="font-semibold text-gray-700 block">4. Final Image Style <span className="text-gray-500 font-normal">(Optional)</span></label>
                    <Switch label="Use Image" checked={styleInputMode === 'image'} onChange={(isChecked) => setStyleInputMode(isChecked ? 'image' : 'text')} />
                </div>
              {styleInputMode === 'text' ? (
                <input
                    id="style-desc"
                    type="text"
                    value={styleDesc}
                    onChange={(e) => setStyleDesc(e.target.value)}
                    placeholder="e.g., cinematic lighting, soft focus"
                    className="w-full p-3 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-shadow duration-200"
                />
              ) : (
                <ImageUploader label="Upload Style Image" onImageUpload={setStyleImage} />
              )}
            </div>

            {/* Step 5: Output Settings */}
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-700 block">5. Output Settings</h3>
              
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-600">Framing</label>
                <div className="flex gap-2">
                  {(['full-body', 'half-body'] as const).map(f => (
                    <button
                      key={f}
                      onClick={() => setFraming(f)}
                      className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors w-full ${framing === f ? 'bg-primary-600 text-white shadow-sm' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
                    >
                      {f === 'full-body' ? 'Full Body' : 'Half Body'}
                    </button>
                  ))}
                </div>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-600">Aspect Ratio</label>
                <div className="grid grid-cols-5 gap-2">
                  {(['1:1', '9:16', '16:9', '4:3', '3:4'] as const).map(ratio => (
                    <button
                      key={ratio}
                      onClick={() => setAspectRatio(ratio)}
                      className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors ${aspectRatio === ratio ? 'bg-primary-600 text-white shadow-sm' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-xs text-gray-500 text-center pt-2">
                The AI will do its best to match these settings, but results may vary.
              </p>
            </div>
            
            {/* Error Message */}
            {error && <div className="text-red-600 bg-red-100 p-3 rounded-lg text-sm">{error}</div>}

            {/* Generate Button */}
            <button
              onClick={handleGenerate}
              disabled={isLoading || isEditLoading || !modelImage}
              className="w-full flex items-center justify-center gap-2 bg-primary-600 text-white font-semibold py-3 px-6 rounded-lg hover:bg-primary-700 focus:outline-none focus:ring-4 focus:ring-primary-300 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-300 shadow-md hover:shadow-lg"
            >
              <SparklesIcon className="w-5 h-5" />
              {isLoading ? 'Generating...' : 'Generate Image'}
            </button>
          </div>

          {/* Image Display Panel */}
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col">
            <GeneratedImageDisplay
              isLoading={isLoading || isEditLoading}
              image={currentResult?.imageUrl ?? null}
              text={currentResult?.text ?? null}
              isEditing={isEditing}
              editPrompt={editPrompt}
              onEditPromptChange={setEditPrompt}
              onEditToggle={handleEditToggle}
              onEditSubmit={handleEditSubmit}
              isEditLoading={isEditLoading}
            />
            <HistoryDisplay
              history={generationHistory}
              currentImageUrl={currentResult?.imageUrl ?? null}
              onSelect={handleSelectFromHistory}
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
