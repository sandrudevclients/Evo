import { GoogleGenAI, Modality, Part } from "@google/genai";

// Ensure the API key is available from environment variables.
const API_KEY = process.env.API_KEY;
if (!API_KEY) {
  // In a real app, you'd show a user-friendly message or disable functionality.
  // For this example, we throw an error to make the problem obvious.
  console.error("API_KEY environment variable is not set.");
  // We don't throw an error here to prevent the app from crashing entirely, 
  // allowing the UI to render and display an error message to the user.
}

const ai = new GoogleGenAI({ apiKey: API_KEY! });

interface ImagePayload {
  base64: string;
  mimeType: string;
}

interface FashionLookParams {
  clothingImage: ImagePayload;
  modelGender: 'male' | 'female';
  modelAppearance: string;
  modelHairColor: string;
  modelAge: string;
  additionalPrompt?: string;
}

interface ProductPhotoParams {
  clothingImage: ImagePayload;
  backgroundPrompt: string;
}

interface EditImageParams {
  sourceImage: ImagePayload;
  prompt: string;
}


export const generateFashionLook = async ({
  clothingImage,
  modelGender,
  modelAppearance,
  modelHairColor,
  modelAge,
  additionalPrompt,
}: FashionLookParams): Promise<string> => {
  if (!API_KEY) {
    throw new Error("Ключ API не настроен. Пожалуйста, убедитесь, что переменная окружения API_KEY установлена.");
  }
  
  const model = 'gemini-2.5-flash-image-preview';

  const clothingImagePart: Part = {
    inlineData: {
      data: clothingImage.base64,
      mimeType: clothingImage.mimeType,
    },
  };

  // Maps for translating keys to Russian prompt phrases
  const appearanceMap: { [key: string]: string } = {
    european: 'европейской внешности',
    asian: 'азиатской внешности',
    african: 'африканской внешности',
    hispanic: 'латиноамериканской внешности',
    middle_eastern: 'ближневосточной внешности',
  };

  const hairColorMap: { [key: string]: string } = {
    blonde: 'со светлыми волосами',
    brunette: 'с каштановыми волосами',
    black: 'с черными волосами',
    red: 'с рыжими волосами',
    gray: 'с седыми волосами',
  };
  
  const ageMap: { [key: string]: string } = {
    infant: 'младенческого возраста (0-2 лет)',
    schoolchild: 'школьного возраста (6-12 лет)',
    teenager: 'подросткового возраста (13-17 лет)',
    young_adult: 'молодого возраста (18-25 лет)',
    adult: 'взрослого возраста (26-40 лет)',
    middle_aged: 'среднего возраста (41-60 лет)',
  };

  const genderText = modelGender === 'female' ? 'женщины-модели' : 'мужчины-модели';
  const appearanceText = appearanceMap[modelAppearance] || '';
  const hairColorText = hairColorMap[modelHairColor] || '';
  const ageText = ageMap[modelAge] || '';
  
  const modelDescriptionParts = [appearanceText, hairColorText, ageText].filter(Boolean).join(', ');
  const modelDescription = modelDescriptionParts ? ` ${modelDescriptionParts}` : '';

  const textPrompt = `Создай фотореалистичное изображение ${genderText}${modelDescription}, одетой в одежду с предоставленного изображения. Модель должна быть показана в полный рост на нейтральном студийном фоне. Одежда должна сидеть естественно. ${additionalPrompt || ''} Результат должен быть только изображением, без текста.`;
  
  const textPart: Part = { text: textPrompt };

  const parts: Part[] = [clothingImagePart, textPart];

  try {
    const response = await ai.models.generateContent({
      model,
      contents: { parts },
      config: {
        responseModalities: [Modality.IMAGE, Modality.TEXT],
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        const base64ImageBytes: string = part.inlineData.data;
        return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
      }
    }

    throw new Error("Не удалось сгенерировать изображение. Модель не вернула изображение.");
  } catch (error) {
    console.error("Ошибка при вызове Gemini API:", error);
    if (error instanceof Error) {
        throw new Error(`Ошибка API: ${error.message}`);
    }
    throw new Error("Произошла неизвестная ошибка при генерации образа.");
  }
};

export const generateProductPhoto = async ({
  clothingImage,
  backgroundPrompt,
}: ProductPhotoParams): Promise<string> => {
  if (!API_KEY) {
    throw new Error("Ключ API не настроен. Пожалуйста, убедитесь, что переменная окружения API_KEY установлена.");
  }
  
  const model = 'gemini-2.5-flash-image-preview';

  const clothingImagePart: Part = {
    inlineData: {
      data: clothingImage.base64,
      mimeType: clothingImage.mimeType,
    },
  };

  const textPrompt = `Создай профессиональное фото товара для интернет-магазина, используя одежду с предоставленного изображения. ${backgroundPrompt ? `Размести одежду на фоне: "${backgroundPrompt}"` : 'Используй нейтральный студийный фон.'} Изображение должно быть высокого качества, хорошо освещенным и без людей. Результат должен быть только изображением, без текста.`;
  
  const textPart: Part = { text: textPrompt };

  const parts: Part[] = [clothingImagePart, textPart];

  try {
    const response = await ai.models.generateContent({
      model,
      contents: { parts },
      config: {
        responseModalities: [Modality.IMAGE, Modality.TEXT],
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        const base64ImageBytes: string = part.inlineData.data;
        return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
      }
    }

    throw new Error("Не удалось сгенерировать изображение. Модель не вернула изображение.");
  } catch (error) {
    console.error("Ошибка при вызове Gemini API:", error);
    if (error instanceof Error) {
        throw new Error(`Ошибка API: ${error.message}`);
    }
    throw new Error("Произошла неизвестная ошибка при генерации образа.");
  }
};

export const editImage = async ({
  sourceImage,
  prompt,
}: EditImageParams): Promise<string> => {
  if (!API_KEY) {
    throw new Error("Ключ API не настроен. Пожалуйста, убедитесь, что переменная окружения API_KEY установлена.");
  }

  const model = 'gemini-2.5-flash-image-preview';

  const sourceImagePart: Part = {
    inlineData: {
      data: sourceImage.base64,
      mimeType: sourceImage.mimeType,
    },
  };

  const textPart: Part = { text: prompt };

  const parts: Part[] = [sourceImagePart, textPart];

  try {
    const response = await ai.models.generateContent({
      model,
      contents: { parts },
      config: {
        responseModalities: [Modality.IMAGE, Modality.TEXT],
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        const base64ImageBytes: string = part.inlineData.data;
        return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
      }
    }

    throw new Error("Не удалось отредактировать изображение. Модель не вернула изображение.");
  } catch (error) {
    console.error("Ошибка при вызове Gemini API:", error);
    if (error instanceof Error) {
        throw new Error(`Ошибка API: ${error.message}`);
    }
    throw new Error("Произошла неизвестная ошибка при редактировании изображения.");
  }
};
