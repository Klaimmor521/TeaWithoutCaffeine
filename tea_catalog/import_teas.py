import pandas as pd
import os
import django
import re

# 1. Указываем настройки Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')

# 2. Инициализируем Django (загружаем модели)
django.setup()

# 3. Импортируем модели
from api.models import Tea, Category, Type, Tone, Origin

def clean(value):
    """Пустая ячейка Excel (NaN) -> пустая строка, остальное -> строка без лишних пробелов."""
    return '' if pd.isna(value) else str(value).strip()

def import_teas_from_excel(file_path):
    """
    Полностью перезаписывает таблицу Tea данными из Excel.
    Файл должен содержать колонки:
    Название, Кофеин (не используется), Категория, Тип, Вкус, Тонус, Эффект, Заметка,
    Время заваривания, Температура воды, Рекомендуемый возраст, Инструкция,
    Срок годности, Условия хранения, Противопоказания, Изображение, Страны происхождения
    """
    # 4. Удаляем все старые записи о чаях
    deleted_count = Tea.objects.count()
    Tea.objects.all().delete()
    print(f"🗑️ Удалено старых чаёв: {deleted_count}")

    # 5. Читаем Excel
    df = pd.read_excel(file_path)

    created = 0
    skipped = 0

    # 6. Проходим по каждой строке
    for index, row in df.iterrows():
        name = row.get('Название')
        if pd.isna(name) or not str(name).strip():
            print(f"⚠️ Строка {index+2}: пропущена (нет названия)")
            skipped += 1
            continue

        name = name.strip()

        # --- ИЗВЛЕЧЕНИЕ МИНИМАЛЬНОГО ВОЗРАСТА ---
        age_text = row.get('Рекомендуемый возраст', '')
        min_age = None
        if pd.notna(age_text) and str(age_text).strip():
            match = re.search(r'\d+', str(age_text))
            if match:
                min_age = int(match.group())

        # --- ПОЛУЧАЕМ ИЛИ СОЗДАЁМ КАТЕГОРИЮ ---
        category_title = row.get('Категория')
        if pd.isna(category_title) or not str(category_title).strip():
            category_title = 'Чай'
        category, _ = Category.objects.get_or_create(title=category_title.strip())

        # --- ПОЛУЧАЕМ ИЛИ СОЗДАЁМ ТИП ---
        type_title = row.get('Тип')
        if pd.isna(type_title) or not str(type_title).strip():
            type_title = 'Другое'
        type_obj, _ = Type.objects.get_or_create(title=type_title.strip())

        # --- ПОЛУЧАЕМ ИЛИ СОЗДАЁМ ТОНУС ---
        tone_title = row.get('Тонус')
        if pd.isna(tone_title) or not str(tone_title).strip():
            tone_title = 'Нейтрально'
        tone, _ = Tone.objects.get_or_create(title=tone_title.strip())

        # --- ОБРАБОТКА СТРАН ПРОИСХОЖДЕНИЯ ---
        origins_text = row.get('Страны происхождения', '')
        origin_objects = []
        if pd.notna(origins_text) and str(origins_text).strip():
            # Разбиваем по запятой и убираем лишние пробелы
            for origin_title in str(origins_text).split(','):
                origin_title = origin_title.strip()
                if origin_title:
                    origin, _ = Origin.objects.get_or_create(title=origin_title)
                    origin_objects.append(origin)
        # Если страны не указаны, добавляем "Не указано"
        if not origin_objects:
            default_origin, _ = Origin.objects.get_or_create(title='Не указано')
            origin_objects = [default_origin]

        # --- СОЗДАЁМ ЧАЙ ---
        tea = Tea(
            name=name,
            description=clean(row.get('Заметка')),
            effect=clean(row.get('Эффект')),
            taste=clean(row.get('Вкус')),
            brew_time=clean(row.get('Время заваривания')),
            water_temp=clean(row.get('Температура воды')),
            age_for_drinking=clean(row.get('Рекомендуемый возраст')),
            min_age=min_age,
            brewing_instruction=clean(row.get('Инструкция')),
            shelf_life=clean(row.get('Срок годности')),
            storage_conditions=clean(row.get('Условия хранения')),
            contraindications=clean(row.get('Противопоказания')),
            image_url=clean(row.get('Изображение')),
            category=category,
            type=type_obj,
            tone=tone,
        )
        tea.save()

        tea.origins.set(origin_objects)
        tea.save()

        created += 1
        print(f"✅ {created}. Добавлен: {tea.name} (возраст: {min_age}, страны: {', '.join([o.title for o in origin_objects])})")

    # 12. Итог
    print(f"\n📊 Итог:")
    print(f"   Всего строк в Excel: {len(df)}")
    print(f"   Создано новых чаёв: {created}")
    print(f"   Пропущено (без названия): {skipped}")
    print(f"   Всего чаёв в базе: {Tea.objects.count()}")

if __name__ == '__main__':
    FILE_PATH = 'C:/Users/Amina/VSCProjects/TeaWithoutCaffeine/TeaWithoutCaffeine/tea_catalog/Напитки_без_кофеина_с_картинками.xlsx' 
    import_teas_from_excel(FILE_PATH)