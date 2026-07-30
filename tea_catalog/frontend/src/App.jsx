import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import Dropdown from 'react-bootstrap/Dropdown'; // Подключаем сам компонент
import 'bootstrap/dist/css/bootstrap.min.css';   // Подключаем стили Bootstrap! (ОБЯЗАТЕЛЬНО)
import './App.css';

const sortOptions = [
  { label: 'По алфавиту (А→Я)', value: 'name-asc' },
  { label: 'По алфавиту (Я→А)', value: 'name-desc' },
  { label: 'Сначала бодрящие', value: 'tonus-bodrit' },
  { label: 'Сначала расслабляющие', value: 'tonus-rasslab' },
  { label: 'Сначала нейтральные', value: 'tonus-neutral' },
];

export default function App() {
  const [search, setSearch] = useState('');
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [selectedTonus, setSelectedTonus] = useState([]);
  const [sortBy, setSortBy] = useState('name-asc');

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
        setError('Не удалось загрузить справочник. Проверь сервер.');
        setLoading(false);
      });
  }, []);

  const allCategories = useMemo(() => [...new Set(teas.map(t => t.category?.title).filter(Boolean))], [teas]);
  const allTypes = useMemo(() => [...new Set(teas.map(t => t.type?.title).filter(Boolean))], [teas]);
  const allTonus = useMemo(() => [...new Set(teas.map(t => t.tone?.title).filter(Boolean))], [teas]);

  const toggleFilter = (filterType, value) => {
    if (!value) return;
    switch (filterType) {
      case 'category': setSelectedCategories(prev => prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value]); break;
      case 'type': setSelectedTypes(prev => prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value]); break;
      case 'tonus': setSelectedTonus(prev => prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value]); break;
      default: break;
    }
  };

  const filteredDrinks = useMemo(() => {
    let drinks = teas;
    if (search.trim()) {
      const query = search.toLowerCase();
      drinks = drinks.filter(d =>
        d.name.toLowerCase().includes(query) ||
        (d.taste && d.taste.toLowerCase().includes(query)) ||
        (d.effect && d.effect.toLowerCase().includes(query)) ||
        (d.description && d.description.toLowerCase().includes(query))
      );
    }
    if (selectedCategories.length > 0) drinks = drinks.filter(d => selectedCategories.includes(d.category?.title));
    if (selectedTypes.length > 0) drinks = drinks.filter(d => selectedTypes.includes(d.type?.title));
    if (selectedTonus.length > 0) drinks = drinks.filter(d => selectedTonus.includes(d.tone?.title));

    const copy = [...drinks];
    switch (sortBy) {
      case 'name-asc': copy.sort((a, b) => a.name.localeCompare(b.name, 'ru')); break;
      case 'name-desc': copy.sort((a, b) => b.name.localeCompare(a.name, 'ru')); break;
      case 'tonus-bodrit': {
        const order = { 'Бодрит': 1, 'Нейтрально': 2, 'Расслабляет': 3 };
        copy.sort((a, b) => (order[a.tone?.title] || 2) - (order[b.tone?.title] || 2)); break;
      }
      case 'tonus-rasslab': {
        const order = { 'Расслабляет': 1, 'Нейтрально': 2, 'Бодрит': 3 };
        copy.sort((a, b) => (order[a.tone?.title] || 2) - (order[b.tone?.title] || 2)); break;
      }
      case 'tonus-neutral': {
        const order = { 'Нейтрально': 1, 'Бодрит': 2, 'Расслабляет': 3 };
        copy.sort((a, b) => (order[a.tone?.title] || 2) - (order[b.tone?.title] || 2)); break;
      }
      default: break;
    }
    return copy;
  }, [teas, search, selectedCategories, selectedTypes, selectedTonus, sortBy]);

  // Вспомогательная функция для рендера Bootstrap Dropdown
  const renderBootstrapDropdown = (label, options, selected, filterType) => {
    const availableOptions = options.filter(opt => !selected.includes(opt));

    return (
      <Dropdown>
        {/* variant="light" делает кнопку белой/светло-серой, чтобы не выбивалась из дизайна */}
        <Dropdown.Toggle variant="light" id={`dropdown-${filterType}`} className="custom-bs-toggle">
          {label}
        </Dropdown.Toggle>

        <Dropdown.Menu>
          {availableOptions.length === 0 ? (
            <Dropdown.Item disabled>Всё выбрано</Dropdown.Item>
          ) : (
            availableOptions.map(opt => (
              <Dropdown.Item key={opt} onClick={() => toggleFilter(filterType, opt)}>
                {opt}
              </Dropdown.Item>
            ))
          )}
        </Dropdown.Menu>
      </Dropdown>
    );
  };

  return (
    <div className="app-container">
      <header className="header">
        <div className="container header-content">
          <div className="logo">
            <img src="/high-resolution-color-logo.png" alt="ZeroCaffeine" className="logo-image" />
          </div>
          <span className="header-subtitle">Справочник напитков без кофеина</span>
        </div>
      </header>

      <main className="main-content container">
        <section className="search-section">
          <h2>Поиск по справочнику</h2>
          <input
            type="text"
            placeholder="Кофе, чай, ромашка, вкус..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="search-input"
          />
        </section>

        <section className="filters-section">
          <div className="filters-row">
            {/* <div className="filter-title">
              <span className="filter-icon">▽</span> Фильтры
            </div> */}

            {/* ВЫЗЫВАЕМ BOOTSTRAP DROPDOWNS */}
            {renderBootstrapDropdown('Категория', allCategories, selectedCategories, 'category')}
            {renderBootstrapDropdown('Тип', allTypes, selectedTypes, 'type')}
            {renderBootstrapDropdown('Тонус', allTonus, selectedTonus, 'tonus')}

            {/* ОТДЕЛЬНЫЙ BOOTSTRAP DROPDOWN ДЛЯ СОРТИРОВКИ */}
            <Dropdown>
              <Dropdown.Toggle variant="light" id="dropdown-sort" className="custom-bs-toggle">
                {sortOptions.find(opt => opt.value === sortBy)?.label || 'Сортировка'}
              </Dropdown.Toggle>
              <Dropdown.Menu>
                {sortOptions.map(opt => (
                  <Dropdown.Item
                    key={opt.value}
                    active={sortBy === opt.value} // Подсвечивает выбранный пункт
                    onClick={() => setSortBy(opt.value)}
                  >
                    {opt.label}
                  </Dropdown.Item>
                ))}
              </Dropdown.Menu>
            </Dropdown>

          </div>

          <div className="active-tags-container">
            {selectedCategories.map(val => (
              <span key={`cat-${val}`} className="active-chip">{val} <button onClick={() => toggleFilter('category', val)}>×</button></span>
            ))}
            {selectedTypes.map(val => (
              <span key={`type-${val}`} className="active-chip">{val} <button onClick={() => toggleFilter('type', val)}>×</button></span>
            ))}
            {selectedTonus.map(val => (
              <span key={`tonus-${val}`} className="active-chip">{val} <button onClick={() => toggleFilter('tonus', val)}>×</button></span>
            ))}
          </div>
        </section>

        {loading ? (
          <div className="message loading">Загрузка травяной магии...</div>
        ) : error ? (
          <div className="message error">{error}</div>
        ) : (
          <>
            <p className="result-count">Найдено напитков: {filteredDrinks.length}</p>
            <div className="tea-grid">
              {filteredDrinks.map(drink => (
                <div key={drink.id} className="tea-card parchment-card">
                  <h3 className="tea-name">{drink.name}</h3>
                  <div className="card-tags">
                    {drink.category?.title && <span className="card-tag">{drink.category.title}</span>}
                    {drink.type?.title && <span className="card-tag">{drink.type.title}</span>}
                    {drink.tone?.title && <span className="card-tag">{drink.tone.title}</span>}
                  </div>
                  <div className="tea-info">
                    {drink.taste && <p><strong>Вкус:</strong> {drink.taste}</p>}
                    {drink.effect && <p><strong>Эффект:</strong> {drink.effect}</p>}
                    {drink.description && <p className="tea-desc">{drink.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}