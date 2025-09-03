export const toBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      // The result is a data URL like "data:image/png;base64,iVBORw0KGgo...".
      // We only want the Base64 part, so we split by the comma and take the second part.
      const base64String = (reader.result as string).split(',')[1];
      if (base64String) {
        resolve(base64String);
      } else {
        reject(new Error("Failed to convert file to Base64."));
      }
    };
    reader.onerror = error => reject(error);
  });
};
