#!/usr/bin/env python3
"""
Подбор картинок для справочника напитков с Wikimedia Commons.

Что делает:
  1. Для каждого напитка из latin_names.csv находит главное фото статьи на английской Википедии
     (если не вышло, ищет по запасному запросу прямо на Commons).
  2. Берёт ТОЛЬКО файлы с подходящей лицензией: Public domain, CC0, CC BY, CC BY-SA.
  3. Скачивает уменьшенную копию (до 700 px по ширине) в frontend/public/images/.
  4. Записывает автора и лицензию в frontend/public/credits.json (для подписи под фото и страницы источников).
  5. Делает review.html: страницу, где можно глазами проверить все картинки за пару минут.
  6. Сохраняет НОВУЮ копию Excel, где в колонке "Изображение" стоит путь images/имя.jpg.
     Исходный Excel не меняется. Структура таблицы остаётся прежней.

Если картинка не понравилась или не нашлась:
  найдите нужный файл на Commons, впишите его имя (например  Matricaria chamomilla 2.jpg)
  в колонку "Файл Commons (вручную)" в latin_names.csv и запустите скрипт ещё раз:
      python fetch_images.py --only "Ромашка"

Запуск из папки tea_catalog (рядом с manage.py):
      pip install requests pillow openpyxl
      python fetch_images.py
"""
import argparse
import csv
import html
import json
import re
import sys
import time
from pathlib import Path

import requests
from PIL import Image
import openpyxl

# ВАЖНО: Wikimedia просит указывать, кто делает запросы. Впишите свой GitHub-ник и почту.
USER_AGENT = 'ZeroCaffeineCatalog/1.0 (https://github.com/Klaimmor521/TeaWithoutCaffeine; arslanova699@gmail.com)'

WIKI_API = 'https://en.wikipedia.org/w/api.php'
COMMONS_API = 'https://commons.wikimedia.org/w/api.php'
MAX_WIDTH = 700          # ширина сохраняемой картинки, px
THUMB_WIDTH = 800        # какую ширину просим у сервера Wikimedia
MIN_SOURCE_WIDTH = 500   # слишком маленькие исходники пропускаем
PAUSE = 0.7              # пауза между запросами, сек

# --- проверка лицензий --------------------------------------------------------
LICENSE_OK = re.compile(
    r'^(cc0|public domain|pd\b|pd-|cc[- ]by(?![- ]n)(-sa)?[- ]?\d|attribution|no restrictions)', re.I)
LICENSE_BAD = re.compile(r'\bnc\b|-nc|\bnd\b|-nd|noncommercial|non-commercial|no derivatives|noderiv|gfdl|fair use|non-free|all rights|unknown|copyrighted', re.I)


def license_ok(short_name: str) -> bool:
    s = (short_name or '').strip()
    if not s:
        return False
    if LICENSE_BAD.search(s):
        return False
    return bool(LICENSE_OK.search(s))


def clean_html(s: str) -> str:
    s = re.sub(r'<[^>]+>', ' ', s or '')
    s = html.unescape(s)
    return re.sub(r'\s+', ' ', s).strip()


# --- транслитерация для имён файлов -------------------------------------------
_TR = dict(zip('абвгдеёжзийклмнопрстуфхцчшщъыьэюя',
               ['a', 'b', 'v', 'g', 'd', 'e', 'e', 'zh', 'z', 'i', 'y', 'k', 'l', 'm', 'n', 'o', 'p', 'r', 's', 't',
                'u', 'f', 'kh', 'ts', 'ch', 'sh', 'shch', '', 'y', '', 'e', 'yu', 'ya']))


def slugify(name: str) -> str:
    s = ''.join(_TR.get(ch, ch) for ch in name.lower())
    s = re.sub(r'[^a-z0-9]+', '-', s).strip('-')
    return s or 'drink'


# --- запросы к API --------------------------------------------------------------
def api_get(session, url, params, tries=4):
    for attempt in range(tries):
        try:
            r = session.get(url, params=params, timeout=30)
            if r.status_code in (429, 500, 502, 503, 504):
                time.sleep(2 * (attempt + 1))
                continue
            r.raise_for_status()
            time.sleep(PAUSE)
            return r.json()
        except (requests.RequestException, ValueError):
            time.sleep(2 * (attempt + 1))
    return None


IIPROPS = 'url|size|mime|extmetadata'
IIMETA = 'LicenseShortName|LicenseUrl|Artist|Credit|UsageTerms'


def wiki_lead_file(session, title):
    data = api_get(session, WIKI_API, {
        'action': 'query', 'format': 'json', 'formatversion': 2, 'redirects': 1,
        'titles': title, 'prop': 'pageimages', 'piprop': 'name'})
    if not data:
        return None
    for p in data.get('query', {}).get('pages', []):
        if p.get('pageimage'):
            return p['pageimage']
    return None


def _parse_page(p):
    ii = (p.get('imageinfo') or [None])[0]
    if not ii:
        return None
    meta = ii.get('extmetadata', {})
    g = lambda k: (meta.get(k) or {}).get('value', '')
    return {
        'title': p.get('title', ''),
        'thumb_url': ii.get('thumburl') or ii.get('url'),
        'width': ii.get('width', 0),
        'mime': ii.get('mime', ''),
        'page': ii.get('descriptionurl', ''),
        'license': clean_html(g('LicenseShortName')),
        'license_url': g('LicenseUrl'),
        'author': clean_html(g('Artist')) or clean_html(g('Credit')),
        'index': p.get('index', 0),
    }


def commons_file_info(session, file_name):
    name = file_name if file_name.lower().startswith('file:') else 'File:' + file_name
    data = api_get(session, COMMONS_API, {
        'action': 'query', 'format': 'json', 'formatversion': 2, 'titles': name,
        'prop': 'imageinfo', 'iiprop': IIPROPS, 'iiurlwidth': THUMB_WIDTH, 'iiextmetadatafilter': IIMETA})
    if not data:
        return None
    for p in data.get('query', {}).get('pages', []):
        if p.get('missing'):
            return None
        info = _parse_page(p)
        if info:
            return info
    return None


def commons_search(session, query, limit=15):
    data = api_get(session, COMMONS_API, {
        'action': 'query', 'format': 'json', 'formatversion': 2, 'generator': 'search',
        'gsrsearch': query + ' filetype:bitmap', 'gsrnamespace': 6, 'gsrlimit': limit,
        'prop': 'imageinfo', 'iiprop': IIPROPS, 'iiurlwidth': THUMB_WIDTH, 'iiextmetadatafilter': IIMETA})
    if not data:
        return []
    out = [i for i in (_parse_page(p) for p in data.get('query', {}).get('pages', [])) if i]
    return sorted(out, key=lambda i: i['index'])


def acceptable(info):
    return bool(info) and info['mime'] in ('image/jpeg', 'image/png', 'image/webp') \
        and info['width'] >= MIN_SOURCE_WIDTH and license_ok(info['license'])


def choose(session, row):
    """Возвращает (info, откуда) или (None, причина)."""
    manual = row['manual'].strip()
    if manual:
        info = commons_file_info(session, manual)
        if info and acceptable(info):
            return info, 'вручную'
        why = 'файл не найден' if not info else f"лицензия «{info['license']}» не подходит или файл слишком мал"
        return None, f'указанный вручную файл не подошёл: {why}'
    if row['wiki']:
        fname = wiki_lead_file(session, row['wiki'])
        if fname:
            info = commons_file_info(session, fname)
            if acceptable(info):
                return info, 'главное фото статьи'
    for q in [row['query'], row['wiki']]:
        if not q:
            continue
        for info in commons_search(session, q):
            if acceptable(info):
                return info, f'поиск на Commons: «{q}»'
    return None, 'ничего подходящего не найдено'


# --- скачивание и сжатие ------------------------------------------------------------
def download_resize(session, url, dest: Path):
    r = None
    for attempt in range(4):
        try:
            r = session.get(url, timeout=60)
            if r.status_code in (429, 500, 502, 503, 504):
                time.sleep(3 * (attempt + 1))
                continue
            r.raise_for_status()
            break
        except requests.RequestException:
            time.sleep(3 * (attempt + 1))
    else:
        return False
    from io import BytesIO
    img = Image.open(BytesIO(r.content))
    img = img.convert('RGB')
    if img.width > MAX_WIDTH:
        h = round(img.height * MAX_WIDTH / img.width)
        img = img.resize((MAX_WIDTH, h), Image.LANCZOS)
    dest.parent.mkdir(parents=True, exist_ok=True)
    img.save(dest, 'JPEG', quality=82, optimize=True)
    time.sleep(PAUSE)
    return True


# --- файлы с результатами ---------------------------------------------------------------
def read_source(path: Path):
    """Читает latin_names.csv (UTF-8 или cp1251) или latin_names.xlsx — 5 колонок в том же порядке."""
    if path.suffix.lower() in ('.xlsx', '.xlsm'):
        wb = openpyxl.load_workbook(path, data_only=True)
        ws = wb.active
        raw = [[('' if c.value is None else str(c.value).strip()) for c in row]
               for row in ws.iter_rows()]
    else:
        data = path.read_bytes()
        text = None
        for enc in ('utf-8-sig', 'utf-8', 'cp1251'):   # страховка на случай старого cp1251
            try:
                text = data.decode(enc)
                break
            except UnicodeDecodeError:
                continue
        if text is None:
            text = data.decode('latin-1', errors='replace')
        lines = text.splitlines()
        if not lines:
            return []
        delim = ';' if lines[0].count(';') >= 2 else ','
        raw = [[c.strip() for c in r] for r in csv.reader(lines, delimiter=delim)]
    if not raw:
        return []
    out = []
    for r in raw[1:]:
        r = (r + [''] * 5)[:5]
        if not r[0]:
            continue
        out.append({'name': r[0], 'wiki': r[1], 'query': r[2],
                    'manual': r[3], 'note': r[4]})
    return out


def write_review(path: Path, items):
    import os
    cards = []
    for it in items:
        if it.get('file') and it.get('path') and Path(it['path']).exists():
            rel = os.path.relpath(Path(it['path']).resolve(), path.resolve().parent).replace('\\', '/')
            body = (f'<img src="{html.escape(rel)}" loading="lazy">'
                    f'<div class="meta"><b>{html.escape(it["name"])}</b><br>'
                    f'{html.escape(it["license"])} · {html.escape(it["author"][:80])}<br>'
                    f'<small>{html.escape(it["from"])}</small><br>'
                    f'<a href="{html.escape(it["page"])}" target="_blank">страница файла</a><br>'
                    f'<code>{html.escape(it["title"].replace("File:", ""))}</code></div>')
            cls = 'card'
        else:
            body = (f'<div class="none">нет картинки</div><div class="meta"><b>{html.escape(it["name"])}</b><br>'
                    f'{html.escape(it["from"])}</div>')
            cls = 'card bad'
        note = f'<div class="note">{html.escape(it["note"])}</div>' if it.get('note') else ''
        cards.append(f'<div class="{cls}">{body}{note}</div>')
    doc = f'''<!doctype html><html lang="ru"><meta charset="utf-8"><title>Проверка картинок</title>
<style>body{{font-family:sans-serif;margin:16px;background:#f5efe0}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}}
.card{{background:#fff;border:1px solid #cdbf9b;border-radius:6px;padding:8px;font-size:13px}}
.card img{{width:100%;height:170px;object-fit:cover;border-radius:4px}}
.bad{{border-color:#b33}} .none{{height:170px;display:flex;align-items:center;justify-content:center;background:#eee}}
.note{{margin-top:6px;color:#8a4b00}} code{{font-size:11px;word-break:break-all}}</style>
<h1>Проверка картинок ({len(items)})</h1>
<p>Красная рамка: картинка не найдена. Чтобы заменить любую, впишите имя файла с Commons в колонку
«Файл Commons (вручную)» в latin_names.csv и запустите: <code>python fetch_images.py --only "Название"</code></p>
<div class="grid">{''.join(cards)}</div></html>'''
    path.write_text(doc, encoding='utf-8')


def update_excel(src: Path, dst: Path, mapping):
    wb = openpyxl.load_workbook(src)
    ws = wb.active
    hdr = [c.value for c in ws[1]]
    ci, cn = hdr.index('Изображение') + 1, hdr.index('Название') + 1
    n = 0
    for r in range(2, ws.max_row + 1):
        name = ws.cell(r, cn).value
        if name in mapping:
            ws.cell(r, ci).value = mapping[name]
            n += 1
    wb.save(dst)
    return n


def main():
    ap = argparse.ArgumentParser(description='Подбор картинок с Wikimedia Commons')
    ap.add_argument('--csv', default='latin_names.csv')
    ap.add_argument('--excel', default='Напитки_без_кофеина_исправленная.xlsx')
    ap.add_argument('--excel-out', default='Напитки_без_кофеина_с_картинками.xlsx')
    ap.add_argument('--images', default='frontend/public/images')
    ap.add_argument('--credits', default='frontend/public/credits.json')
    ap.add_argument('--review', default='review.html')
    ap.add_argument('--state', default='image_state.json')
    ap.add_argument('--only', help='обработать только эти названия (через запятую)')
    ap.add_argument('--force', action='store_true', help='скачать заново, даже если файл уже есть')
    a = ap.parse_args()

    if 'YOUR-' in USER_AGENT:
        sys.exit('Откройте fetch_images.py и впишите свой GitHub-ник и почту в USER_AGENT (вверху файла).')

    base = Path('.')
    rows = read_source(Path(a.csv))
    only = {s.strip() for s in a.only.split(',')} if a.only else None
    state_path = Path(a.state)
    state = json.loads(state_path.read_text(encoding='utf-8')) if state_path.exists() else {}

    session = requests.Session()
    session.headers['User-Agent'] = USER_AGENT
    used = set()
    results = []
    for row in rows:
        name = row['name']
        slug = slugify(name)
        n = 2
        while slug in used:
            slug = f'{slugify(name)}-{n}'
            n += 1
        used.add(slug)
        rel = f'images/{slug}.jpg'
        dest = Path(a.images) / f'{slug}.jpg'
        st = state.get(name)
        skip = (only and name not in only) or (not only and not a.force and st and st.get('file') == rel
                                               and dest.exists() and st.get('manual') == row['manual'])
        if skip:
            if st and dest.exists():
                results.append({**st, 'name': name, 'note': row['note']})
            else:
                results.append({'name': name, 'from': 'ещё не обрабатывалось', 'note': row['note']})
            continue
        print(f'→ {name} ...', end=' ', flush=True)
        info, how = choose(session, row)
        if not info:
            print('не найдено:', how)
            state.pop(name, None)
            results.append({'name': name, 'from': how, 'note': row['note']})
            continue
        if not download_resize(session, info['thumb_url'], dest):
            print('не скачалось')
            results.append({'name': name, 'from': 'ошибка скачивания', 'note': row['note']})
            continue
        item = {'name': name, 'file': rel, 'path': str(dest), 'title': info['title'], 'page': info['page'],
                'license': info['license'], 'license_url': info['license_url'], 'author': info['author'],
                'from': how, 'manual': row['manual']}
        state[name] = item
        results.append({**item, 'note': row['note']})
        print('ok:', info['license'], '|', how)
        state_path.write_text(json.dumps(state, ensure_ascii=False, indent=1), encoding='utf-8')

    done = [r for r in results if r.get('file')]
    credits = {r['file']: {'name': r['name'], 'author': r['author'], 'license': r['license'],
                           'license_url': r['license_url'], 'page': r['page'], 'title': r['title']} for r in done}
    Path(a.credits).parent.mkdir(parents=True, exist_ok=True)
    Path(a.credits).write_text(json.dumps(credits, ensure_ascii=False, indent=1), encoding='utf-8')
    write_review(Path(a.review), results)
    cnt = update_excel(Path(a.excel), Path(a.excel_out), {r['name']: r['file'] for r in done})
    print(f'\nГотово. Картинок: {len(done)} из {len(results)}. Записано путей в Excel: {cnt} -> {a.excel_out}')
    print(f'Проверьте картинки: откройте {a.review} в браузере.')
    if len(done) < len(results):
        print('Без картинки остались:', ', '.join(r['name'] for r in results if not r.get('file')))


if __name__ == '__main__':
    main()
