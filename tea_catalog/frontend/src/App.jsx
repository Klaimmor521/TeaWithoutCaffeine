import { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

function App() {
  const [teas, setTeas] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get('http://127.0.0.1:8000/api/teas/')
      .then(response => {
        setTeas(response.data);
        setLoading(false);
      })
      .catch(error => {
        console.error('Ошибка загрузки:', error);
        setLoading(false);
      });
  }, []);

  if (loading) return <div>Загрузка чаёв...</div>;

  return (
    <div className="app">
      <h1>Моя коллекция чаёв</h1>
      <div className="tea-grid">
        {teas.map(tea => (
          <div key={tea.id} className="tea-card">
            <h3>{tea.name}</h3>
            <p>Категория: {tea.category}</p>
            <p>{tea.origin}</p>
            <p>{tea.flavor_notes}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;