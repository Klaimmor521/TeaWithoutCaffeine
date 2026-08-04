import { useState, useEffect, useMemo, useRef } from 'react';
import axios from 'axios';
import Dropdown from 'react-bootstrap/Dropdown';
import 'bootstrap/dist/css/bootstrap.min.css';
import './App.css';
import { motion, AnimatePresence } from 'framer-motion';

const sortOptions = [
  { label: 'По алфавиту (А→Я)', value: 'name-asc' },
  { label: 'По алфавиту (Я→А)', value: 'name-desc' },
  { label: 'Сначала бодрящие', value: 'tonus-bodrit' },
  { label: 'Сначала расслабляющие', value: 'tonus-rasslab' },
  { label: 'Сначала нейтральные', value: 'tonus-neutral' },
];

const AnimatedSortDropdown = ({ label, options, value, onSelect }) => {
  const [isOpen, setIsOpen] = useState(false);

  const handleToggle = (nextShow) => setIsOpen(nextShow);

  const handleSelect = (val) => {
    onSelect(val);
    setIsOpen(false);
  };

  return (
    <Dropdown show={isOpen} onToggle={handleToggle}>
      <Dropdown.Toggle variant="light" className="custom-bs-toggle">
        {label}
      </Dropdown.Toggle>
      <Dropdown.Menu>
        <AnimatePresence mode="wait">
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {options.map(opt => (
                <Dropdown.Item
                  key={opt.value}
                  active={value === opt.value}
                  onClick={() => handleSelect(opt.value)}
                >
                  {opt.label}
                </Dropdown.Item>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </Dropdown.Menu>
    </Dropdown>
  );
};

const AnimatedDropdown = ({ label, options, selected, filterType, onToggleFilter }) => 
{
  const [isOpen, setIsOpen] = useState(false);

  const availableOptions = options.filter(opt => !selected.includes(opt));

  const handleToggle = (nextShow) => setIsOpen(nextShow);

  const handleSelect = (value) => {
    onToggleFilter(filterType, value);
    setIsOpen(false);
  };

  return (
    <Dropdown show={isOpen} onToggle={handleToggle}>
      <Dropdown.Toggle variant="light" className="custom-bs-toggle">
        {label}
      </Dropdown.Toggle>
      
      <Dropdown.Menu>
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              {availableOptions.length === 0 ? (
                <Dropdown.Item disabled>Всё выбрано</Dropdown.Item>
              ) : (
                availableOptions.map(opt => (
                  <Dropdown.Item key={opt} onClick={() => handleSelect(opt)}>
                    {opt}
                  </Dropdown.Item>
                ))
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </Dropdown.Menu>
    </Dropdown>
  );
};

export default function App() 
{
  const [search, setSearch] = useState('');
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [selectedTonus, setSelectedTonus] = useState([]);
  const [sortBy, setSortBy] = useState('name-asc');

  const [teas, setTeas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedTea, setSelectedTea] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);

  const audioRef = useRef(null);
  useEffect(() => {
    audioRef.current = new Audio('/sounds/paper_slide.wav');
    audioRef.current.volume = 0.3;
    audioRef.current.load();
  }, []);

  const playPaperSound = () => {
    if (!audioRef.current) return;
    
    if (!audioRef.current.paused) return;
    
    audioRef.current.currentTime = 0;
    audioRef.current.play().catch(err => console.warn(err));
  };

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

  const openModal = (tea) => {
    setSelectedTea(tea);
    playPaperSound();
  };
  const closeModal = () => {
    setSelectedTea(null);
  };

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

  const resetFilters = () => {
      setSearch('');
      setSelectedCategories([]);
      setSelectedTypes([]);
      setSelectedTonus([]);
      setSortBy('name-asc');
      setCurrentPage(1);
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

  // Пагинация
  const itemsPerPage = 20;
  const totalPages = Math.ceil(filteredDrinks.length / itemsPerPage);
  const paginatedDrinks = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredDrinks.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredDrinks, currentPage]);

  useEffect(() => {
    setTimeout(() => setCurrentPage(1), 0);
  }, [search, selectedCategories, selectedTypes, selectedTonus, sortBy]);

  useEffect(() => {
    const grid = document.querySelector('.tea-grid');
    if (grid) {
      grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [currentPage]);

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
          <div className="filters-header">
            <span className="filters-label">🔍 Фильтры</span>
            {(search || selectedCategories.length > 0 || selectedTypes.length > 0 || selectedTonus.length > 0) && (
              <button className="reset-btn" onClick={resetFilters}>
                Сбросить ✕
              </button>
            )}
          </div>
          <div className="filters-row">

            <AnimatedDropdown
              label="Категория"
              options={allCategories}
              selected={selectedCategories}
              filterType="category"
              onToggleFilter={toggleFilter}
            />
            <AnimatedDropdown
              label="Тип"
              options={allTypes}
              selected={selectedTypes}
              filterType="type"
              onToggleFilter={toggleFilter}
            />
            <AnimatedDropdown
              label="Тонус"
              options={allTonus}
              selected={selectedTonus}
              filterType="tonus"
              onToggleFilter={toggleFilter}
            />

            <AnimatedSortDropdown
              label={sortOptions.find(opt => opt.value === sortBy)?.label || 'Сортировка'}
              options={sortOptions}
              value={sortBy}
              onSelect={setSortBy}
            />

          </div>

          <div className="active-tags-container">
            <AnimatePresence>
              {selectedCategories.map(val => (
                <motion.span
                  key={`cat-${val}`}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  className="active-chip"
                >
                  {val} <button onClick={() => toggleFilter('category', val)}>×</button>
                </motion.span>
              ))}
            </AnimatePresence>

            {/* Теги типов */}
            <AnimatePresence>
              {selectedTypes.map(val => (
                <motion.span
                  key={`type-${val}`}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  className="active-chip"
                >
                  {val} <button onClick={() => toggleFilter('type', val)}>×</button>
                </motion.span>
              ))}
            </AnimatePresence>

            {/* Теги тонуса */}
            <AnimatePresence>
              {selectedTonus.map(val => (
                <motion.span
                  key={`tonus-${val}`}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  className="active-chip"
                >
                  {val} <button onClick={() => toggleFilter('tonus', val)}>×</button>
                </motion.span>
              ))}
            </AnimatePresence>
          </div>
        </section>

        {loading ? (
          <div className="message loading">Загрузка травяной магии...</div>
        ) : error ? (
          <div className="message error">{error}</div>
        ) : (
          <>
            <p className="result-count">Найдено напитков: {filteredDrinks.length}</p>
            <AnimatePresence mode="wait">
              <motion.div
                key={filteredDrinks.length}
                className="tea-grid"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
              >
                {paginatedDrinks.map((drink, index) => (
                  <motion.div
                    key={drink.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.1, delay: index * 0.005 }}
                    className="tea-card parchment-card"
                    onClick={() => openModal(drink)}
                    style={{ cursor: 'pointer' }}
                    whileHover={{ y: -4, boxShadow: '0 8px 16px rgba(0,0,0,0.15)' }}
                    transition={{ type: 'spring', stiffness: 300 }}
                  >
                    <h3 className="tea-name">{drink.name}</h3>
                    <div className="card-tags">
                      {drink.category?.title && <span className="card-tag">{drink.category.title}</span>}
                      {drink.type?.title && <span className="card-tag">{drink.type.title}</span>}
                      {drink.tone?.title && <span className="card-tag">{drink.tone.title}</span>}
                    </div>
                    <div className="tea-info">
                      {drink.taste && <p><strong>Вкус:</strong> {drink.taste}</p>}
                      {drink.effect && <p><strong>Эффект:</strong> {drink.effect}</p>}
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </AnimatePresence>
          </>
        )}

        {/* Пагинация */}
        {totalPages > 1 && !loading && !error && (
          <div className="pagination-container">
            <button
              className="pagination-btn"
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
            >
              ←
            </button>

            <div className="pagination-pages">
              {[...Array(totalPages)].map((_, idx) => {
                const page = idx + 1;
                if (
                  page === 1 ||
                  page === totalPages ||
                  Math.abs(page - currentPage) <= 1
                ) {
                  return (
                    <button
                      key={page}
                      className={`pagination-page-btn ${page === currentPage ? 'active' : ''}`}
                      onClick={() => setCurrentPage(page)}
                    >
                      {page}
                    </button>
                  );
                }
                if (page === currentPage - 2 || page === currentPage + 2) {
                  return <span key={page} className="pagination-ellipsis">…</span>;
                }
                return null;
              })}
            </div>

            <button
              className="pagination-btn"
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
            >
              →
            </button>
          </div>
        )}
      </main>

      {/* Футер */}
      <footer className="footer">
        <div className="container footer-content">
          <div className="footer-column">
            <img src="/high-resolution-color-logo.png" alt="ZeroCaffeine" className="footer-logo" />
            <p className="footer-mission">
              Цель проекта — собрать в одном месте проверенную информацию о напитках без кофеина.
            </p>
          </div>

          <div className="footer-column">
            <h4>О проекте</h4>
            <p>
              Мы стараемся публиковать только актуальную и проверенную информацию.
              Однако перед употреблением рекомендуем дополнительно консультироваться со специалистами.
            </p>
          </div>

          <div className="footer-column">
            <h4>Контакты</h4>
            <div className="footer-socials">
              <a href="https://t.me/Klaimmor521" target="_blank" rel="noopener noreferrer" className="footer-social-link"><img src="/telegram_icon.png" alt="Telegram" className="social-icon"/></a>
              <a href="https://bsky.app/profile/klaimmor521.bsky.social" target="_blank" rel="noopener noreferrer" className="footer-social-link"><img src="/bluesky_icon.png" alt="BlueSky" className="social-icon"/></a>
              <a href="https://vk.ru/aminaaslan" target="_blank" rel="noopener noreferrer" className="footer-social-link"><img src="/vk_icon.png" alt="VK" className="social-icon"/></a>
              <a href="https://github.com/Klaimmor521" target="_blank" rel="noopener noreferrer" className="footer-social-link"><img src="/github_icon.png" alt="GitHub" className="social-icon"/></a>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} ZeroCaffeine. Все права защищены.</p>
        </div>
      </footer>
      
      {/* Модальное окно */}
      <AnimatePresence>
        {selectedTea && (
          <motion.div 
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeModal}
          >
            <motion.div 
              className="modal-content"
              initial={{ scale: 0.9, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 30 }}
              transition={{ type: 'spring', damping: 20, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button className="modal-close" onClick={closeModal}>✕</button>
              <div className="modal-body">
                <div className="modal-image">
                  {selectedTea.image_url ? (
                    <img src={selectedTea.image_url} alt={selectedTea.name} />
                  ) : (
                    <div className="modal-image-placeholder">🍵</div>
                  )}
                </div>
                <div className="modal-info">
                  <h2>{selectedTea.name}</h2>
                  <div className="modal-tags">
                    {selectedTea.category?.title && <span className="modal-tag">{selectedTea.category.title}</span>}
                    {selectedTea.type?.title && <span className="modal-tag">{selectedTea.type.title}</span>}
                    {selectedTea.tone?.title && <span className="modal-tag">{selectedTea.tone.title}</span>}
                    {selectedTea.origin?.title && <span className="modal-tag">{selectedTea.origin.title}</span>}
                  </div>
                  <p><strong>Описание:</strong> {selectedTea.description || '—'}</p>
                  <p><strong>Эффект:</strong> {selectedTea.effect || '—'}</p>
                  <p><strong>Вкус:</strong> {selectedTea.taste || '—'}</p>
                  {selectedTea.brew_time && <p><strong>Время заваривания:</strong> {selectedTea.brew_time} сек.</p>}
                  {selectedTea.water_temp && <p><strong>Температура воды:</strong> {selectedTea.water_temp} °C</p>}
                  {selectedTea.age_for_drinking && <p><strong>Рекомендуемый возраст:</strong> {selectedTea.age_for_drinking}</p>}
                  {selectedTea.brewing_instruction && <p><strong>Инструкция:</strong> {selectedTea.brewing_instruction}</p>}
                  {selectedTea.shelf_life && <p><strong>Срок годности:</strong> {selectedTea.shelf_life}</p>}
                  {selectedTea.storage_conditions && <p><strong>Условия хранения:</strong> {selectedTea.storage_conditions}</p>}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}