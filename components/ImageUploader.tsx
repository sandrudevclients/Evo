import React, { useRef, useState, useEffect } from 'react';

interface ImageUploaderProps {
  id: string;
  label: string;
  onImageSelect: (file: File | null) => void;
  // FIX: Changed JSX.Element to React.ReactElement to resolve "Cannot find namespace 'JSX'" error.
  icon: React.ReactElement;
  required?: boolean;
  initialImageUrl?: string | null;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ id, label, onImageSelect, icon, required = false, initialImageUrl = null }) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(initialImageUrl);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setPreviewUrl(initialImageUrl);
  }, [initialImageUrl]);


  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setPreviewUrl(null);
    }
    onImageSelect(file);
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleRemoveImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPreviewUrl(null);
    onImageSelect(null);
    if (fileInputRef.current) {
        fileInputRef.current.value = "";
    }
  }

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-300 mb-2">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <div
        onClick={handleUploadClick}
        className="mt-1 flex justify-center items-center px-6 pt-5 pb-6 border-2 border-slate-600 border-dashed rounded-md cursor-pointer hover:border-blue-500 transition-colors bg-slate-900/50"
      >
        {previewUrl ? (
          <div className="relative group">
            <img src={previewUrl} alt="Предпросмотр" className="max-h-48 rounded-md" />
            <div 
                onClick={handleRemoveImage}
                className="absolute top-1 right-1 bg-red-600 text-white rounded-full h-6 w-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow-lg"
                title="Удалить изображение"
            >
              &#x2715;
            </div>
          </div>
        ) : (
          <div className="space-y-1 text-center">
            <div className="mx-auto h-12 w-12 text-slate-400">
                {icon}
            </div>
            <div className="flex text-sm text-slate-500">
              <p className="pl-1">Нажмите для загрузки</p>
            </div>
            <p className="text-xs text-slate-600">PNG, JPG, WEBP</p>
          </div>
        )}
      </div>
      <input
        id={id}
        name={id}
        type="file"
        ref={fileInputRef}
        className="sr-only"
        accept="image/png, image/jpeg, image/webp"
        onChange={handleFileChange}
      />
    </div>
  );
};

export default ImageUploader;