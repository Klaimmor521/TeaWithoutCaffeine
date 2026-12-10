import { useState, useEffect, useMemo, useRef } from 'react';
import axios from 'axios';
import Dropdown from 'react-bootstrap/Dropdown';
import 'bootstrap/dist/css/bootstrap.min.css';
import './App.css';
import { motion, AnimatePresence } from 'framer-motion';

const asset = (path) => `${import.meta.env.BASE_URL}${path}`;
const imgSrc = (u) => (/^https?:\/\//.test(u) ? u : asset(u));

const sortOptions = [
  { label: 'По алфавиту (А→Я)', value: 'name-asc' },
  { label: 'По алфавиту (Я→А)', value: 'name-desc' },
  { label: 'Сначала бодрящие', value: 'tonus-bodrit' },
  { label: 'Сначала расслабляющие', value: 'tonus-rasslab' },
  { label: 'Сначала нейтральные', value: 'tonus-neutral' },
];

const ageOptions = [
  { label: 'Любой возраст', value: null },
  { label: 'Подходит с 3 лет', value: 3 },
  { label: 'Подходит с 6 лет', value: 6 },
  { label: 'Подходит с 12 лет', value: 12 },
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

  const [credits, setCredits] = useState({});
  const [showCredits, setShowCredits] = useState(false);

  const [selectedTea, setSelectedTea] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);

  const [selectedOrigins, setSelectedOrigins] = useState([]);

  const [selectedAge, setSelectedAge] = useState(null);

  const audioRef = useRef(null);
  useEffect(() => {
    audioRef.current = new Audio(asset('sounds/paper_slide.wav'));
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
    axios.get(asset('teas.json'))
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

  const allOrigins = useMemo(() => {
  const originsSet = new Set();
  teas.forEach(tea => {
      if (tea.origins) {
        tea.origins.forEach(o => originsSet.add(o.title));
      }
    });
    return [...originsSet];
  }, [teas]);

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
      setSelectedOrigins([]);
      setSelectedAge(null);
      setSortBy('name-asc');
      setCurrentPage(1);
    };

  const hasActiveFilters =
    search.trim() !== '' ||
    selectedCategories.length > 0 ||
    selectedTypes.length > 0 ||
    selectedTonus.length > 0 ||
    selectedOrigins.length > 0 ||
    selectedAge !== null;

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
    if (selectedAge) {
      drinks = drinks.filter(d => d.min_age && d.min_age <= selectedAge);
    }
    if (selectedOrigins.length > 0) {
      drinks = drinks.filter(d => 
        d.origins && d.origins.some(o => selectedOrigins.includes(o.title))
      );
    }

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
  }, [teas, search, selectedCategories, selectedTypes, selectedTonus, sortBy, selectedAge, selectedOrigins]);

  // Пагинация
  const itemsPerPage = 20;
  const totalPages = Math.ceil(filteredDrinks.length / itemsPerPage);
  const paginatedDrinks = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredDrinks.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredDrinks, currentPage]);

  useEffect(() => {
    setTimeout(() => setCurrentPage(1), 0);
  }, [search, selectedCategories, selectedTypes, selectedTonus, selectedOrigins, selectedAge, sortBy]);

  useEffect(() => {
    const grid = document.querySelector('.tea-grid');
    if (grid) {
      grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [currentPage]);

  useEffect(() => {
  axios.get(asset('credits.json'))
    .then(res => setCredits(res.data))
    .catch(() => {});
  }, []);

  return (
    <div className="app-container">
      <header className="header">
        <div className="container header-content">
          <div className="logo">
            <img src={asset('high-resolution-color-logo.png')} alt="ZeroCaffeine" className="logo-image" />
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
            <span className="filters-label">
              <img src={asset('search.png')} alt="Фильтры" className="icon" /> Фильтры
            </span>
            {hasActiveFilters && (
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
              label={ageOptions.find(opt => opt.value === selectedAge)?.label || '👶 Возраст'}
              options={ageOptions}
              value={selectedAge}
              onSelect={setSelectedAge}
            />

            {/* Фильтр по странам */}
            <AnimatedDropdown
              label="Страна"
              options={allOrigins}
              selected={selectedOrigins}
              filterType="origin"
              onToggleFilter={(type, value) => {
                setSelectedOrigins(prev => 
                  prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value]
                );
              }}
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

            {/* Теги стран */}
            <AnimatePresence>
              {selectedOrigins.map(val => (
                <motion.span
                  key={`origin-${val}`}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  className="active-chip"
                >
                  {val} <button onClick={() => {
                    setSelectedOrigins(prev => prev.filter(v => v !== val));
                  }}>×</button>
                </motion.span>
              ))}
            </AnimatePresence>

            {/* Тег возраста (если выбран) */}
            <AnimatePresence>
              {selectedAge !== null && (
                <motion.span
                  key={`age-${selectedAge}`}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  className="active-chip"
                >
                  {ageOptions.find(opt => opt.value === selectedAge)?.label || `До ${selectedAge} лет`}
                  <button onClick={() => setSelectedAge(null)}>×</button>
                </motion.span>
              )}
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
                    className="tea-card parchment-card"
                    onClick={() => openModal(drink)}
                    style={{ cursor: 'pointer' }}
                    whileHover={{ y: -4, boxShadow: '0 8px 16px rgba(0,0,0,0.15)' }}
                    transition={{
                      duration: 0.1,
                      delay: index * 0.005,
                      type: 'spring',
                      stiffness: 300,
                      damping: 20,
                    }}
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
                    {(drink.brew_time || drink.water_temp) && (
                      <div className="tea-brew">
                        {drink.brew_time && (
                          <span>
                            <img src={asset('time2.png')} alt="Время" className="icon" /> {drink.brew_time}
                          </span>
                        )}
                        {drink.water_temp && (
                          <span>
                            <img src={asset('temperatura.png')} alt="Температура" className="icon" /> {drink.water_temp}
                          </span>
                        )}
                      </div>
                    )}
                    {(drink.min_age || (drink.origins && drink.origins.length > 0)) && (
                      <div className="tea-meta">
                        {drink.min_age && (
                          <div className="tea-age">
                            <span>
                              <img src={asset('age.png')} alt="Возраст" className="icon" /> {drink.age_for_drinking || `с ${drink.min_age} лет`}
                            </span>
                          </div>
                        )}
                        {drink.origins && drink.origins.length > 0 && (
                          <span className="tea-origins">
                            <img src={asset('planet.png')} alt="Страны" className="icon" /> {drink.origins.map(o => o.title).join(', ')}
                          </span>
                        )}
                      </div>
                    )}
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
            <img src={asset('high-resolution-color-logo.png')} alt="ZeroCaffeine" className="footer-logo" />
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

            <p>
              <button className="footer-link-btn" onClick={() => setShowCredits(true)}>
                Источники изображений
              </button>
            </p>
          </div>

          <div className="footer-column">
            <h4>Контакты</h4>
            <div className="footer-socials">
              <a href="https://t.me/Klaimmor521" target="_blank" rel="noopener noreferrer" className="footer-social-link"><img src={asset('telegram_icon.png')} alt="Telegram" className="social-icon"/></a>
              <a href="https://bsky.app/profile/klaimmor521.bsky.social" target="_blank" rel="noopener noreferrer" className="footer-social-link"><img src={asset('bluesky_icon.png')} alt="BlueSky" className="social-icon"/></a>
              <a href="https://vk.ru/aminaaslan" target="_blank" rel="noopener noreferrer" className="footer-social-link"><img src={asset('vk_icon.png')} alt="VK" className="social-icon"/></a>
              <a href="https://github.com/Klaimmor521" target="_blank" rel="noopener noreferrer" className="footer-social-link"><img src={asset('github_icon.png')} alt="GitHub" className="social-icon"/></a>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} ZeroCaffeine. Все права защищены.</p>
        </div>
      </footer>
      
      {/* Модальное окно */}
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
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button className="modal-close" onClick={closeModal} title="Закрыть">✕</button>
              
              <div className="modal-body-botanical">
                
                {/* 1. ЗАГОЛОВОК */}
                <h2 className="botanical-title">{selectedTea.name}</h2>
                
                {/* 2. ВЕРХНЯЯ ЛИНИЯ */}
                <hr className="botanical-divider" />
                
                {/* 3. КАРТИНКА */}
                <div className="botanical-image-container">
                  {selectedTea.image_url ? (
                    <>
                      <img
                        src={imgSrc(selectedTea.image_url)}
                        alt={selectedTea.name}
                        className="botanical-image"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                      />
                      {credits[selectedTea.image_url] && (
                        <p className="botanical-credit">
                          Фото: {credits[selectedTea.image_url].author || 'автор не указан'},{' '}
                          <a href={credits[selectedTea.image_url].page} target="_blank" rel="noopener noreferrer">
                            {credits[selectedTea.image_url].license}
                          </a>
                        </p>
                      )}
                    </>
                  ) : (
                    <div className="botanical-image-placeholder">🌿</div>
                  )}
                </div>

                {/* 4. НИЖНЯЯ ЛИНИЯ */}
                <hr className="botanical-divider" />

                {/* 5. ТЕГИ (Твои любимые, выровненные по центру) */}
                <div className="botanical-tags">
                  {selectedTea.category?.title && <span className="card-tag">{selectedTea.category.title}</span>}
                  {selectedTea.type?.title && <span className="card-tag">{selectedTea.type.title}</span>}
                  {selectedTea.tone?.title && <span className="card-tag">{selectedTea.tone.title}</span>}
                  {selectedTea.origins && selectedTea.origins.length > 0 && (
                    <span className="card-tag">{selectedTea.origins.map(o => o.title).join(', ')}</span>
                  )}
                </div>

                {/* 6. ОПИСАНИЕ И ТЕКСТ */}
                <div className="botanical-content">
                  
                  {/* Кратко: Вкус и Эффект (по центру для красоты) */}
                  {(selectedTea.taste || selectedTea.effect) && (
                    <div className="botanical-taste-effect">
                      {selectedTea.taste && <p><strong>Вкус:</strong> {selectedTea.taste}</p>}
                      {selectedTea.effect && <p><strong>Эффект:</strong> {selectedTea.effect}</p>}
                    </div>
                  )}

                  {/* Само описание */}
                  {selectedTea.description && (
                    <div className="botanical-description">
                      <p className="botanical-journal-text">{selectedTea.description}</p>
                    </div>
                  )}

                  {/* Блок характеристик*/}
                  {(selectedTea.brew_time || selectedTea.water_temp || selectedTea.shelf_life || selectedTea.age_for_drinking) && (
                    <div className="botanical-stats">
                      {selectedTea.brew_time && (
                        <span>
                          <img src={asset('time2.png')} alt="Время" className="icon" /> {selectedTea.brew_time}
                        </span>
                      )}
                      {selectedTea.water_temp && (
                        <span>
                          <img src={asset('temperatura.png')} alt="Температура" className="icon" /> {selectedTea.water_temp}
                        </span>
                      )}
                      {selectedTea.age_for_drinking && (
                        <span>
                          <img src={asset('age.png')} alt="Возраст" className="icon" /> {selectedTea.age_for_drinking}
                        </span>
                      )}
                      {selectedTea.shelf_life && (
                        <span>
                          <img src={asset('time1.png')} alt="Срок" className="icon" /> {selectedTea.shelf_life}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Инструкции и хранение */}
                  <div className="botanical-footer-info">
                    {selectedTea.brewing_instruction && (
                      <p><strong>Как заваривать:</strong> {selectedTea.brewing_instruction}</p>
                    )}
                    {selectedTea.storage_conditions && (
                      <p><strong>Хранение:</strong> {selectedTea.storage_conditions}</p>
                    )}
                  </div>

                  {/* Противопоказания */}
                  {selectedTea.contraindications && (
                    <div className="botanical-warning">
                      <strong>
                        <img src={asset('warning.png')} alt="Противопоказания" className="icon" /> Противопоказания:
                      </strong> {selectedTea.contraindications}
                    </div>
                  )}

                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCredits && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowCredits(false)}
          >
            <motion.div
              className="modal-content"
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button className="modal-close" onClick={() => setShowCredits(false)} title="Закрыть">✕</button>
              <div className="modal-body-botanical">
                <h2 className="botanical-title">Источники изображений</h2>
                <hr className="botanical-divider" />
                <p>Фотографии взяты с Wikimedia Commons и используются по свободным лицензиям.</p>
                <ul className="credits-list">
                  {Object.values(credits)
                    .sort((a, b) => a.name.localeCompare(b.name, 'ru'))
                    .map(c => (
                      <li key={c.name}>
                        <strong>{c.name}</strong>: {c.author || 'автор не указан'},{' '}
                        <a href={c.page} target="_blank" rel="noopener noreferrer">{c.license}</a>
                      </li>
                    ))}
                </ul>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}