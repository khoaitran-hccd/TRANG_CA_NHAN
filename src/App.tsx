import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { WeddingPage } from './pages/WeddingPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<WeddingPage />} />
        <Route path="/:slug" element={<WeddingPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
