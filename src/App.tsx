import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AdminPage } from './pages/AdminPage';
import { WeddingPage } from './pages/WeddingPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<WeddingPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/:slug" element={<WeddingPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
