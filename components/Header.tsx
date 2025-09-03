import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="py-6">
      <div className="container mx-auto text-center">
        <h1 className="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">
          EVA 3.0
        </h1>
        <p className="mt-4 text-lg text-slate-400 max-w-2xl mx-auto">
          Загрузите фото одежды, выберите модель или создайте профессиональное фото товара.
        </p>
      </div>
    </header>
  );
};

export default Header;
