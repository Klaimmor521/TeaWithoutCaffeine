import { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

function App() {
  const [teas, setTeas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    axios.get('http://127.0.0.1:8000/api/teas/')
      .then(response => {
        setTeas(response.data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Ошибка загрузки:', err);
        setError('Не удалось загрузить чаи. Проверь, что Django запущен.');
        setLoading(false);
      });
  }, []);

  if (loading) return <div className="loading">Загрузка чаёв...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="app">
      <h1>Напитки без кофеина</h1>
      <div className="tea-grid">
        {teas.map(tea => (
          <div className="tea-card" key={tea.id}>
            <h2 className="tea-name">{tea.name}</h2>
            <p className="tea-category">Категория: {tea.category?.title || '—'}</p>
            <p className="tea-type">Тип: {tea.type?.title || '—'}</p>
            <p className="tea-taste">Вкус: {tea.taste || '—'}</p>
            <p className="tea-tone">Тонус: {tea.tone?.title || '—'}</p>
            <p className="tea-effect">Эффект: {tea.effect || '—'}</p>
            {/* Если есть описание/заметка, покажем */}
            {tea.description && <p className="tea-description">{tea.description}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;