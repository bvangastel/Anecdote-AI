import React, { useState } from 'react';
import ImageUploader from './components/ImageUploader';
import { generateScenarioImage, GlobalScenarioInputs, PersonScenarioInput } from './services/geminiService';
import { ImageUploadState, AppStatus, AspectRatio } from './types';

// Predefined style tags for the user to mix and match
const STYLE_TAGS = [
  "Cinematisch",
  "Fotorealistisch",
  "Jaren 90 Polaroid",
  "Studio Belichting",
  "National Geographic Stijl",
  "Neon Cyberpunk",
  "Olieverfschilderij",
  "Zwart-wit",
  "Vintage",
  "Filmische korrel",
  "Dramatisch Contrast",
  "Zacht Focus",
  "Anime Stijl",
  "3D Render"
];

// Suggestions data
const SUGGESTIONS = {
  setting: [
    "Op de maan",
    "In een middeleeuwse kerker",
    "Op de mainstage van Tomorrowland",
    "In een drukke metro in Tokyo",
    "Op een onbewoond eiland"
  ],
  action: [
    "Vechtend met een beer",
    "Een TED-talk geven",
    "Jongleren met brandende fakkels",
    "Een selfie maken met een alien",
    "De afwas doen"
  ],
  outfit: [
    "In een astronautenpak",
    "Als Romeinse gladiator",
    "In een felroze konijnenpak",
    "In een strakke smoking",
    "Als piraat met houten been"
  ],
  anecdote: [
    "Ze gleden uit over een bananenschil",
    "Niemand had door dat ze geen broek aan hadden",
    "De koningin keek hen boos aan",
    "Ze hielden een rubberen kip vast"
  ]
};

const App: React.FC = () => {
  // State for multiple images
  const [images, setImages] = useState<ImageUploadState[]>([]);
  
  // Global Inputs
  const [globalInputs, setGlobalInputs] = useState<GlobalScenarioInputs>({
    setting: '',
    anecdote: '',
    extra: ''
  });

  // Per Person Inputs (keyed by image ID)
  const [personInputs, setPersonInputs] = useState<Record<string, PersonScenarioInput>>({});

  // Style State
  const [selectedStyleTags, setSelectedStyleTags] = useState<string[]>(["Fotorealistisch"]);
  const [customStyleInput, setCustomStyleInput] = useState<string>("");
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGlobalInputChange = (field: keyof GlobalScenarioInputs, value: string) => {
    setGlobalInputs(prev => ({ ...prev, [field]: value }));
  };

  const handlePersonInputChange = (id: string, field: keyof PersonScenarioInput, value: string) => {
    setPersonInputs(prev => ({
      ...prev,
      [id]: {
        ...prev[id],
        [field]: value
      }
    }));
  };

  // Ensure personInputs entries exist when images change
  const handleImagesChange = (newImages: ImageUploadState[]) => {
    setImages(newImages);
    setPersonInputs(prev => {
      const newState = { ...prev };
      newImages.forEach(img => {
        if (!newState[img.id]) {
          newState[img.id] = { action: '', outfit: '' };
        }
      });
      return newState;
    });
  };

  const toggleStyleTag = (tag: string) => {
    setSelectedStyleTags(prev => 
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const addCustomStyle = () => {
    if (customStyleInput.trim()) {
      setSelectedStyleTags(prev => [...prev, customStyleInput.trim()]);
      setCustomStyleInput("");
    }
  };

  const handleGenerate = async () => {
    if (images.length === 0) {
      setErrorMsg("Upload eerst minstens één foto.");
      return;
    }
    
    // Validation: Check if names are filled
    const missingNames = images.some(img => !img.name || img.name.trim() === '');
    if (missingNames) {
      setErrorMsg("Geef elke persoon een naam bij de geuploade foto's.");
      return;
    }

    if (!globalInputs.setting.trim()) {
      setErrorMsg("Vul een setting in.");
      return;
    }

    setStatus(AppStatus.LOADING);
    setErrorMsg(null);
    setGeneratedImageUrl(null);

    try {
      const resultUrl = await generateScenarioImage(
        images,
        globalInputs,
        personInputs,
        aspectRatio,
        selectedStyleTags
      );
      setGeneratedImageUrl(resultUrl);
      setStatus(AppStatus.SUCCESS);
    } catch (err: any) {
      setStatus(AppStatus.ERROR);
      setErrorMsg(err.message || "Afbeelding genereren mislukt. Probeer het opnieuw.");
    }
  };

  const renderGlobalInput = (
    id: keyof GlobalScenarioInputs,
    label: string,
    placeholder: string,
    suggestions?: string[]
  ) => (
    <div className="mb-5">
      <label className="block mb-2 text-sm font-medium text-slate-700">
        {label}
      </label>
      <input
        type="text"
        className="w-full p-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all text-slate-700 placeholder:text-slate-400"
        placeholder={placeholder}
        value={globalInputs[id]}
        onChange={(e) => handleGlobalInputChange(id, e.target.value)}
        disabled={status === AppStatus.LOADING}
      />
      {suggestions && (
        <div className="flex flex-wrap gap-2 mt-2">
          {suggestions.map((sug) => (
            <button
              key={sug}
              onClick={() => handleGlobalInputChange(id, sug)}
              className="text-xs bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 py-1 px-3 rounded-full border border-slate-200 transition-colors"
            >
              {sug}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Left Panel: Source */}
      <div className="w-full md:w-1/2 p-6 md:p-10 flex flex-col border-b md:border-b-0 md:border-r border-slate-200 bg-white shadow-sm z-10 h-auto md:h-screen">
        <header className="mb-8 flex-shrink-0">
          <div className="flex items-center gap-2 mb-2">
            <span className="bg-indigo-600 text-white p-1 rounded">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a10 10 0 1 0 10 10H12V2z"></path><path d="M12 2a10 10 0 0 1 10 10h-10V2z"></path><path d="M12 12l9.9 9.9"></path><path d="M12 12l-9.9 9.9"></path></svg>
            </span>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Anecdote AI</h1>
          </div>
          <p className="text-slate-500">
            Upload foto's en geef elke persoon een naam. Creëer daarna een uniek scenario!
          </p>
        </header>

        <div className="flex-1 flex flex-col gap-6 overflow-hidden">
          <div className="flex-1 min-h-[400px] flex flex-col">
             <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3 flex-shrink-0">1. Upload Portretten & Namen</h2>
             <div className="flex-1 overflow-hidden">
               <ImageUploader images={images} onImagesChange={handleImagesChange} />
             </div>
          </div>
        </div>
      </div>

      {/* Right Panel: Controls & Result */}
      <div className="w-full md:w-1/2 p-6 md:p-10 flex flex-col bg-slate-50 md:h-screen md:overflow-y-auto">
        
        {/* Input Section */}
        <div className="mb-8 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">2. Stel het Scenario Samen</h2>
          
          {/* Global Setting */}
          {renderGlobalInput('setting', 'Setting (Waar?)', 'bv. In de woestijn, op kantoor...', SUGGESTIONS.setting)}
          
          {/* Dynamic Person Inputs */}
          {images.length > 0 ? (
            <div className="mb-6 p-4 bg-slate-50 rounded-xl border border-slate-100">
              <h3 className="text-sm font-semibold text-slate-700 mb-4">Handelingen & Outfits per Persoon</h3>
              {images.map((img) => (
                <div key={img.id} className="mb-6 last:mb-0">
                  <div className="flex items-center gap-2 mb-2">
                    <img src={img.previewUrl} alt="" className="w-6 h-6 rounded-full object-cover" />
                    <span className="text-sm font-bold text-slate-900">{img.name || 'Naamloze persoon'}</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-slate-500 mb-1 block">Handeling</label>
                      <input 
                        type="text"
                        placeholder={`Wat doet ${img.name || 'deze persoon'}?`}
                        className="w-full p-2 text-sm rounded-lg border border-slate-200 outline-none focus:border-indigo-500"
                        value={personInputs[img.id]?.action || ''}
                        onChange={(e) => handlePersonInputChange(img.id, 'action', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-500 mb-1 block">Outfit</label>
                      <input 
                        type="text"
                        placeholder={`Wat draagt ${img.name || 'deze persoon'}?`}
                        className="w-full p-2 text-sm rounded-lg border border-slate-200 outline-none focus:border-indigo-500"
                        value={personInputs[img.id]?.outfit || ''}
                        onChange={(e) => handlePersonInputChange(img.id, 'outfit', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              ))}
              {/* Simple Suggestions for Inspiration */}
              <div className="mt-3 text-xs text-slate-400">
                <p className="mb-1 font-medium">Inspiratie voor acties:</p>
                <div className="flex flex-wrap gap-1">
                  {SUGGESTIONS.action.slice(0,3).map(s => <span key={s} className="bg-white border border-slate-200 px-2 py-0.5 rounded text-slate-500">{s}</span>)}
                </div>
              </div>
            </div>
          ) : (
            <div className="mb-6 p-4 bg-yellow-50 text-yellow-700 rounded-xl text-sm border border-yellow-100">
              Upload eerst foto's om acties en outfits per persoon in te stellen.
            </div>
          )}

          {renderGlobalInput('anecdote', 'Grappige Anekdote', 'bv. Ze vergaten dat cactussen prikken...', SUGGESTIONS.anecdote)}
          {renderGlobalInput('extra', 'Extra Toevoeging', 'bv. Met een papegaai op de achtergrond...', undefined)}

          <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4 mt-8">3. Bepaal je Stijl</h2>
          
          {/* Aspect Ratio Selector */}
          <div className="mb-6">
            <label className="block mb-2 text-sm font-medium text-slate-700">Beeldverhouding</label>
            <div className="flex gap-2">
              {(['1:1', '16:9', '9:16'] as AspectRatio[]).map((ratio) => (
                <button
                  key={ratio}
                  onClick={() => setAspectRatio(ratio)}
                  className={`
                    flex-1 py-2 px-3 rounded-lg border text-sm font-medium transition-all
                    ${aspectRatio === ratio 
                      ? 'bg-indigo-50 border-indigo-500 text-indigo-700 ring-1 ring-indigo-500' 
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                    }
                  `}
                >
                  {ratio === '1:1' ? 'Vierkant' : ratio === '16:9' ? 'Landschap' : 'Portret'} ({ratio})
                </button>
              ))}
            </div>
          </div>

          {/* Style Builder */}
          <div className="mb-6">
            <label className="block mb-2 text-sm font-medium text-slate-700">Stijlkenmerken</label>
            <div className="flex flex-wrap gap-2 mb-3">
              {STYLE_TAGS.map((tag) => {
                const isSelected = selectedStyleTags.includes(tag);
                return (
                  <button
                    key={tag}
                    onClick={() => toggleStyleTag(tag)}
                    className={`
                      px-3 py-1.5 rounded-full text-xs font-medium border transition-all
                      ${isSelected
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                      }
                    `}
                  >
                    {tag} {isSelected && '✓'}
                  </button>
                );
              })}
              {/* Display Custom Added Tags */}
              {selectedStyleTags.filter(t => !STYLE_TAGS.includes(t)).map(tag => (
                 <button
                 key={tag}
                 onClick={() => toggleStyleTag(tag)}
                 className="px-3 py-1.5 rounded-full text-xs font-medium border transition-all bg-indigo-600 text-white border-indigo-600 shadow-sm"
               >
                 {tag} ✓
               </button>
              ))}
            </div>
            
            <div className="flex gap-2">
              <input 
                type="text" 
                placeholder="Eigen stijlkenmerk toevoegen (bv. 'Wes Anderson kleuren')" 
                className="flex-1 p-2 text-sm rounded-lg border border-slate-200 outline-none focus:border-indigo-500"
                value={customStyleInput}
                onChange={(e) => setCustomStyleInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addCustomStyle()}
              />
              <button 
                onClick={addCustomStyle}
                className="px-4 py-2 bg-slate-100 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-200"
              >
                Toevoegen
              </button>
            </div>
          </div>
          
          <div className="mt-8 flex items-center justify-between pt-4 border-t border-slate-100">
            <span className="text-xs text-slate-400">
              Mogelijk gemaakt door Gemini 2.5 Flash Image
            </span>
            <button
              onClick={handleGenerate}
              disabled={status === AppStatus.LOADING || images.length === 0 || !globalInputs.setting}
              className={`
                px-6 py-3 rounded-lg font-semibold text-white shadow-md transition-all flex items-center gap-2
                ${status === AppStatus.LOADING || images.length === 0 || !globalInputs.setting
                  ? 'bg-slate-300 cursor-not-allowed shadow-none'
                  : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-lg active:scale-95'
                }
              `}
            >
              {status === AppStatus.LOADING ? (
                <>
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Dromen...</span>
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7"></path><line x1="16" y1="5" x2="22" y2="5"></line><line x1="19" y1="2" x2="19" y2="8"></line><circle cx="9" cy="9" r="2"></circle><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"></path></svg>
                  <span>Genereer Scène</span>
                </>
              )}
            </button>
          </div>
          {errorMsg && (
            <div className="mt-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100 flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
              {errorMsg}
            </div>
          )}
        </div>

        {/* Result Section */}
        <div className="flex-1 flex flex-col min-h-[400px]">
          <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">4. Resultaat</h2>
          
          <div className="flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden relative">
            {generatedImageUrl ? (
               <div className="w-full h-full flex flex-col">
                 <div className="flex-1 bg-slate-100 relative flex items-center justify-center p-4">
                   <img 
                      src={generatedImageUrl} 
                      alt="Generated humorous scenario" 
                      className="max-w-full max-h-full object-contain shadow-lg rounded-md"
                   />
                 </div>
                 <div className="p-4 bg-white border-t border-slate-100 flex justify-between items-center">
                    <span className="text-sm font-medium text-slate-600">Succesvol gegenereerd!</span>
                    <a 
                      href={generatedImageUrl} 
                      download="anecdote-ai-result.png"
                      className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-colors"
                    >
                      Download Afbeelding
                    </a>
                 </div>
               </div>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-300 p-8 text-center">
                {status === AppStatus.LOADING ? (
                   <div className="flex flex-col items-center animate-pulse">
                      <div className="w-16 h-16 bg-slate-200 rounded-full mb-4"></div>
                      <div className="h-4 w-32 bg-slate-200 rounded mb-2"></div>
                      <div className="h-4 w-24 bg-slate-200 rounded"></div>
                   </div>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="mb-4 opacity-50">
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                      <circle cx="8.5" cy="8.5" r="1.5"/>
                      <polyline points="21 15 16 10 5 21"/>
                    </svg>
                    <p className="text-lg font-medium">Nog geen afbeelding gegenereerd</p>
                    <p className="text-sm mt-1">Vul het scenario in en klik op Genereer!</p>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
        
      </div>
    </div>
  );
};

export default App;