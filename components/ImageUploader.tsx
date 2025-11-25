import React, { useRef } from 'react';
import { ImageUploadState } from '../types';

interface ImageUploaderProps {
  images: ImageUploadState[];
  onImagesChange: (newImages: ImageUploadState[]) => void;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ images, onImagesChange }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    // Use Array.from to convert FileList to array, and cast to File[] to satisfy TypeScript
    const fileList = Array.from(files) as File[];
    
    // Process all files concurrently
    const promises = fileList.map(file => processFile(file));

    Promise.all(promises).then(newImages => {
      // Filter out nulls (failed uploads)
      const validImages = newImages.filter((img): img is ImageUploadState => img !== null);
      if (validImages.length > 0) {
        onImagesChange([...images, ...validImages]);
      }
    });
    
    // Reset input so the same file can be selected again if needed
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const processFile = (file: File): Promise<ImageUploadState | null> => {
    return new Promise((resolve) => {
      // Basic validation
      if (!file.type.startsWith('image/')) {
        alert('Upload alstublieft een geldig afbeeldingsbestand.');
        resolve(null);
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        const base64Data = result.split(',')[1];
        
        const newImage: ImageUploadState = {
          id: crypto.randomUUID(),
          file: file,
          previewUrl: result,
          base64: base64Data,
          mimeType: file.type,
          name: '' // Initialize with empty name
        };

        resolve(newImage);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (idToRemove: string) => {
    onImagesChange(images.filter(img => img.id !== idToRemove));
  };

  const updateName = (id: string, newName: string) => {
    onImagesChange(images.map(img => 
      img.id === id ? { ...img, name: newName } : img
    ));
  };

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full h-full flex flex-col">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept="image/png, image/jpeg, image/webp"
        multiple // Allow multiple files selection
      />

      {images.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 h-full overflow-y-auto pr-1 pb-4">
          {images.map((img, index) => (
            <div key={img.id} className="flex flex-col gap-2">
              <div className="relative group aspect-square bg-slate-100 rounded-xl overflow-hidden border-2 border-slate-200 shadow-sm">
                <img
                  src={img.previewUrl}
                  alt={`Person ${index + 1}`}
                  className="w-full h-full object-cover"
                />
                <button
                  onClick={() => removeImage(img.id)}
                  className="absolute top-2 right-2 bg-red-500 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-md hover:bg-red-600"
                  title="Verwijderen"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
              </div>
              <input 
                type="text" 
                placeholder={`Naam Persoon ${index + 1}`}
                value={img.name}
                onChange={(e) => updateName(img.id, e.target.value)}
                className="w-full p-2 text-sm rounded-lg border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-200 outline-none transition-all"
              />
            </div>
          ))}
          
          {/* Add Button */}
          <button
            onClick={triggerUpload}
            className="aspect-square flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 hover:bg-slate-100 hover:border-indigo-400 transition-all text-slate-500 hover:text-indigo-600 min-h-[150px]"
          >
             <div className="w-10 h-10 bg-indigo-50 rounded-full flex items-center justify-center mb-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
             </div>
             <span className="text-sm font-medium">Extra Persoon</span>
          </button>
        </div>
      ) : (
        <div
          onClick={triggerUpload}
          className="flex-1 min-h-[300px] w-full border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 hover:bg-slate-100 hover:border-indigo-400 transition-all cursor-pointer flex flex-col items-center justify-center p-8 text-center"
        >
          <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-slate-800">Upload Foto's</h3>
          <p className="text-slate-500 mt-2 text-sm max-w-xs">
            Selecteer één of meerdere foto's. Je kunt hierna per foto een naam opgeven.
          </p>
        </div>
      )}
    </div>
  );
};

export default ImageUploader;