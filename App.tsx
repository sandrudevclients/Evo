import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import ImageUploader from './components/ImageUploader';
import LoadingSpinner from './components/LoadingSpinner';
import { generateFashionLook, generateProductPhoto, editImage } from './services/geminiService';
import { toBase64 } from './utils/fileUtils';

const VALID_LICENSE_KEY = 'flpolfreelancer';
const LOCAL_STORAGE_KEY = 'eva_license_key';

// Helper function to safely check authentication status from localStorage
const getIsAuthenticated = (): boolean => {
    try {
        // Use of localStorage can be blocked by browser settings, especially in iframes.
        return localStorage.getItem(LOCAL_STORAGE_KEY) === VALID_LICENSE_KEY;
    } catch (e) {
        console.warn("Could not access localStorage. Authentication will not be persisted.", e);
        return false;
    }
};


// Define SVG icons as separate components outside the main App component
// to prevent them from being recreated on every render.
const ClothingIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
    </svg>
);

const SourceImageIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
);


const DownloadIcon = () => (
     <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
    </svg>
);

const EditIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L15.232 5.232z" />
    </svg>
);


const App: React.FC = () => {
    // Authentication state
    const [isAuthenticated, setIsAuthenticated] = useState(getIsAuthenticated());
    const [licenseKeyInput, setLicenseKeyInput] = useState('');

    // Form state
    const [generationMode, setGenerationMode] = useState<'model' | 'product' | 'edit'>('model');
    const [clothingImage, setClothingImage] = useState<File | null>(null);
    const [modelGender, setModelGender] = useState<'male' | 'female'>('female');
    const [modelAppearance, setModelAppearance] = useState('european');
    const [modelHairColor, setModelHairColor] = useState('brunette');
    const [modelAge, setModelAge] = useState('young_adult');
    const [additionalPrompt, setAdditionalPrompt] = useState('');
    const [backgroundPrompt, setBackgroundPrompt] = useState('');

    // Edit mode state
    const [sourceImageForEdit, setSourceImageForEdit] = useState<File | null>(null);
    const [sourceImageUrlForEdit, setSourceImageUrlForEdit] = useState<string | null>(null);
    const [editPrompt, setEditPrompt] = useState('');

    // App status state
    const [generatedImage, setGeneratedImage] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [lastGenerationMode, setLastGenerationMode] = useState<'model' | 'product' | 'edit' | null>(null);

    const handleLicenseKeySubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (licenseKeyInput === VALID_LICENSE_KEY) {
            try {
                localStorage.setItem(LOCAL_STORAGE_KEY, licenseKeyInput);
                setIsAuthenticated(true);
            } catch (err) {
                console.error("Failed to save license key to localStorage:", err);
                // If localStorage fails, we can still proceed, but the auth state won't persist.
                setIsAuthenticated(true);
                alert("Ключ принят, но не может быть сохранен для будущих сессий. Возможно, localStorage отключен в вашем браузере.");
            }
        } else {
            setError("Неверный лицензионный ключ.");
        }
    };


    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        setIsLoading(true);
        setGeneratedImage(null);
        setError(null);
        setLastGenerationMode(generationMode);

        try {
            let imageUrl: string;

            if (generationMode === 'model') {
                if (!clothingImage) {
                    setError('Пожалуйста, загрузите изображение одежды.');
                    setIsLoading(false);
                    return;
                }
                const base64Image = await toBase64(clothingImage);
                const imagePayload = { base64: base64Image, mimeType: clothingImage.type };
                imageUrl = await generateFashionLook({
                    clothingImage: imagePayload,
                    modelGender,
                    modelAppearance,
                    modelHairColor,
                    modelAge,
                    additionalPrompt,
                });
            } else if (generationMode === 'product') {
                if (!clothingImage) {
                    setError('Пожалуйста, загрузите изображение одежды.');
                    setIsLoading(false);
                    return;
                }
                 const base64Image = await toBase64(clothingImage);
                 const imagePayload = { base64: base64Image, mimeType: clothingImage.type };
                 imageUrl = await generateProductPhoto({
                    clothingImage: imagePayload,
                    backgroundPrompt,
                 });
            } else { // 'edit' mode
                if (!sourceImageForEdit && !sourceImageUrlForEdit) {
                    setError('Пожалуйста, загрузите или выберите изображение для редактирования.');
                    setIsLoading(false);
                    return;
                }
                 if (!editPrompt) {
                    setError('Пожалуйста, введите, что нужно изменить.');
                    setIsLoading(false);
                    return;
                }
                let base64Image: string;
                let mimeType: string;

                if (sourceImageForEdit) {
                    base64Image = await toBase64(sourceImageForEdit);
                    mimeType = sourceImageForEdit.type;
                } else { // sourceImageUrlForEdit must exist
                    const parts = sourceImageUrlForEdit!.split(',');
                    const mimeTypePart = parts[0].split(':')[1].split(';')[0];
                    base64Image = parts[1];
                    mimeType = mimeTypePart;
                }
                const imagePayload = { base64: base64Image, mimeType: mimeType };
                imageUrl = await editImage({
                    sourceImage: imagePayload,
                    prompt: editPrompt
                });
            }
            
            setGeneratedImage(imageUrl);
        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'Произошла неизвестная ошибка.';
            setError(`Не удалось сгенерировать изображение: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleEditGeneratedImage = () => {
        if (!generatedImage) return;
        setGenerationMode('edit');
        setSourceImageUrlForEdit(generatedImage);
        setSourceImageForEdit(null); // Clear any uploaded file
        setEditPrompt(''); // Clear previous edit prompt
        setGeneratedImage(null); // Clear the result panel
        setError(null);
        // Scroll to top to show the form
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    if (!isAuthenticated) {
        return (
            <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-4">
                <div className="w-full max-w-md bg-slate-800 p-8 rounded-lg shadow-2xl">
                    <h2 className="text-2xl font-bold text-center text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500 mb-6">Активация EVA 3.0</h2>
                    <form onSubmit={handleLicenseKeySubmit}>
                        <div className="mb-4">
                            <label htmlFor="licenseKey" className="block text-sm font-medium text-slate-300 mb-2">Лицензионный ключ</label>
                            <input
                                type="password"
                                id="licenseKey"
                                value={licenseKeyInput}
                                onChange={(e) => setLicenseKeyInput(e.target.value)}
                                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-md text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                required
                            />
                        </div>
                        {error && <p className="text-red-500 text-sm mb-4">{error}</p>}
                        <button
                            type="submit"
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md transition-colors duration-300"
                        >
                            Активировать
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-900 text-white font-sans">
            <main className="container mx-auto p-4 md:p-8">
                <Header />
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
                    {/* Left Column: Form */}
                    <div className="bg-slate-800/50 p-6 md:p-8 rounded-xl shadow-2xl border border-slate-700">
                        <form onSubmit={handleSubmit} className="space-y-6">
                            
                            {/* Generation Mode Switcher */}
                             <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">Режим генерации</label>
                                <div className="flex bg-slate-900 rounded-md p-1">
                                    <button type="button" onClick={() => setGenerationMode('model')} className={`flex-1 py-2 text-sm font-medium rounded ${generationMode === 'model' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-700'}`}>На модели</button>
                                    <button type="button" onClick={() => setGenerationMode('product')} className={`flex-1 py-2 text-sm font-medium rounded ${generationMode === 'product' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-700'}`}>Фото товара</button>
                                    <button type="button" onClick={() => setGenerationMode('edit')} className={`flex-1 py-2 text-sm font-medium rounded ${generationMode === 'edit' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-700'}`}>Редактор</button>
                                </div>
                            </div>
                            
                            {generationMode === 'model' && (
                                <>
                                    <ImageUploader
                                        id="clothing-image"
                                        label="Фото одежды"
                                        onImageSelect={setClothingImage}
                                        icon={<ClothingIcon />}
                                        required
                                    />
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label htmlFor="model-gender" className="block text-sm font-medium text-slate-300 mb-2">Пол модели</label>
                                            <select id="model-gender" value={modelGender} onChange={(e) => setModelGender(e.target.value as 'male' | 'female')} className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                                                <option value="female">Женщина</option>
                                                <option value="male">Мужчина</option>
                                            </select>
                                        </div>
                                         <div>
                                            <label htmlFor="model-age" className="block text-sm font-medium text-slate-300 mb-2">Возраст</label>
                                            <select id="model-age" value={modelAge} onChange={(e) => setModelAge(e.target.value)} className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                                                <option value="infant">Младенец (0-2)</option>
                                                <option value="schoolchild">Школьник (6-12)</option>
                                                <option value="teenager">Подросток (13-17)</option>
                                                <option value="young_adult">Молодой (18-25)</option>
                                                <option value="adult">Взрослый (26-40)</option>
                                                <option value="middle_aged">Средний возраст (41-60)</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div>
                                        <label htmlFor="model-appearance" className="block text-sm font-medium text-slate-300 mb-2">Внешность</label>
                                        <select id="model-appearance" value={modelAppearance} onChange={(e) => setModelAppearance(e.target.value)} className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                                            <option value="european">Европейская</option>
                                            <option value="asian">Азиатская</option>
                                            <option value="african">Африканская</option>
                                            <option value="hispanic">Латиноамериканская</option>
                                            <option value="middle_eastern">Ближневосточная</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label htmlFor="model-hair-color" className="block text-sm font-medium text-slate-300 mb-2">Цвет волос</label>
                                        <select id="model-hair-color" value={modelHairColor} onChange={(e) => setModelHairColor(e.target.value)} className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                                            <option value="blonde">Блонд</option>
                                            <option value="brunette">Шатен</option>
                                            <option value="black">Черные</option>
                                            <option value="red">Рыжие</option>
                                            <option value="gray">Седые</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label htmlFor="additional-prompt" className="block text-sm font-medium text-slate-300 mb-2">Дополнительные пожелания</label>
                                        <textarea id="additional-prompt" rows={3} value={additionalPrompt} onChange={(e) => setAdditionalPrompt(e.target.value)} className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Например: модель улыбается, позирует на улице..."></textarea>
                                    </div>
                                </>
                            )}
                            
                            {generationMode === 'product' && (
                                <>
                                    <ImageUploader
                                        id="clothing-image"
                                        label="Фото одежды"
                                        onImageSelect={setClothingImage}
                                        icon={<ClothingIcon />}
                                        required
                                    />
                                    <div>
                                        <label htmlFor="background-prompt" className="block text-sm font-medium text-slate-300 mb-2">Описание фона</label>
                                        <textarea id="background-prompt" rows={3} value={backgroundPrompt} onChange={(e) => setBackgroundPrompt(e.target.value)} className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Например: на деревянном столе, студийный белый фон, в интерьере лофт..."></textarea>
                                    </div>
                                </>
                            )}
                            
                            {generationMode === 'edit' && (
                                <>
                                    <ImageUploader
                                        id="source-image-edit"
                                        label="Исходное изображение"
                                        onImageSelect={(file) => {
                                            setSourceImageForEdit(file);
                                            // If user uploads, it overrides the one from "edit" button
                                            if (file) {
                                                setSourceImageUrlForEdit(null);
                                            }
                                        }}
                                        icon={<SourceImageIcon />}
                                        required
                                        initialImageUrl={sourceImageUrlForEdit}
                                    />
                                    <div>
                                        <label htmlFor="edit-prompt" className="block text-sm font-medium text-slate-300 mb-2">Что нужно изменить?</label>
                                        <textarea id="edit-prompt" rows={3} value={editPrompt} onChange={(e) => setEditPrompt(e.target.value)} className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Например: добавь шляпу, измени фон на пляж..."></textarea>
                                    </div>
                                </>
                            )}


                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full flex justify-center items-center bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-bold py-3 px-4 rounded-md transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isLoading ? 'Генерация...' : 'Сгенерировать образ'}
                            </button>
                        </form>
                    </div>

                    {/* Right Column: Display */}
                    <div className="bg-slate-800/50 p-4 rounded-xl shadow-2xl border border-slate-700 flex items-center justify-center min-h-[400px] lg:min-h-full">
                        {isLoading ? (
                            <LoadingSpinner />
                        ) : error ? (
                            <div className="text-center text-red-400 bg-red-900/50 p-4 rounded-md">
                                <h3 className="font-bold mb-2">Ошибка</h3>
                                <p>{error}</p>
                            </div>
                        ) : generatedImage ? (
                            <div className="flex flex-col items-center justify-center gap-4 h-full w-full">
                               <div className="flex-grow flex items-center justify-center overflow-hidden p-2">
                                    <img src={generatedImage} alt="Сгенерированный образ" className="max-w-full max-h-full object-contain rounded-lg" />
                               </div>
                               <div className="flex flex-wrap justify-center gap-4">
                                    <a
                                        href={generatedImage}
                                        download={`eva_generated_image_${Date.now()}.png`}
                                        className="inline-flex items-center justify-center bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-6 rounded-md transition-colors duration-300"
                                        aria-label="Скачать сгенерированное изображение"
                                    >
                                        <DownloadIcon />
                                        <span>Скачать</span>
                                    </a>
                                    {lastGenerationMode !== 'edit' && (
                                        <button
                                            onClick={handleEditGeneratedImage}
                                            className="inline-flex items-center justify-center bg-sky-600 hover:bg-sky-700 text-white font-bold py-2 px-6 rounded-md transition-colors duration-300"
                                            aria-label="Редактировать сгенерированное изображение"
                                        >
                                            <EditIcon />
                                            <span>Редактировать</span>
                                        </button>
                                    )}
                               </div>
                            </div>
                        ) : (
                             <div className="text-center text-slate-500">
                                <p className="text-lg">Здесь появится результат</p>
                                <p className="text-sm">Заполните форму и нажмите "Сгенерировать образ"</p>
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
};

export default App;