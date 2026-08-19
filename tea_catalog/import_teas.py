import pandas as pd
import os
import django

# 1. Указываем настройки Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')

# 2. Инициализируем Django (загружаем модели)
django.setup()

# 3. Импортируем модели
from api.models import Tea, Category, Type, Tone, Origin

def import_teas_from_excel(file_path):
    """
    Полностью перезаписывает таблицу Tea данными из Excel.
    Файл должен содержать колонки:
    Название, Кофеин (не используется), Категория, Тип, Вкус, Тонус, Эффект, Заметка
    """
    # 4. Удаляем все старые записи о чаях
    deleted_count = Tea.objects.count()
    Tea.objects.all().delete()
    print(f"🗑️ Удалено старых чаёв: {deleted_count}")

    # 5. Читаем Excel
    df = pd.read_excel(file_path)

    # 6. Получаем или создаём стандартную страну происхождения
    default_origin, _ = Origin.objects.get_or_create(title='Не указано')

    created = 0
    skipped = 0

    # 7. Проходим по каждой строке
    for index, row in df.iterrows():
        name = row.get('Название')
        if pd.isna(name) or not str(name).strip():
            print(f"⚠️ Строка {index+2}: пропущена (нет названия)")
            skipped += 1
            continue

        name = name.strip()

        # 8. Получаем или создаём категорию
        category_title = row.get('Категория')
        if pd.isna(category_title) or not str(category_title).strip():
            category_title = 'Чай'
        category, _ = Category.objects.get_or_create(title=category_title.strip())

        # 9. Получаем или создаём тип
        type_title = row.get('Тип')
        if pd.isna(type_title) or not str(type_title).strip():
            type_title = 'Другое'
        type_obj, _ = Type.objects.get_or_create(title=type_title.strip())

        # 10. Получаем или создаём тонус
        tone_title = row.get('Тонус')
        if pd.isna(tone_title) or not str(tone_title).strip():
            tone_title = 'Нейтрально'
        tone, _ = Tone.objects.get_or_create(title=tone_title.strip())

        # 11. Создаём чай
        tea = Tea(
            name=name,
            description=row.get('Заметка', ''),
            effect=row.get('Эффект', ''),
            taste=row.get('Вкус', ''),
            brew_time=row.get('Время заваривания', ''),
            water_temp=row.get('Температура воды', ''),
            age_for_drinking=row.get('Рекомендуемый возраст', ''),
            brewing_instruction=row.get('Инструкция', ''),
            shelf_life=row.get('Срок годности', ''),
            storage_conditions=row.get('Условия хранения', ''),
            contraindications=row.get('Противопоказания', ''),
            image_url=row.get('Изображение', ''),
            category=category,
            type=type_obj,
            tone=tone,
            origin=default_origin,
        )
        tea.save()
        created += 1
        print(f"✅ {created}. Добавлен: {tea.name}")

    # 12. Итог
    print(f"\n📊 Итог:")
    print(f"   Всего строк в Excel: {len(df)}")
    print(f"   Создано новых чаёв: {created}")
    print(f"   Пропущено (без названия): {skipped}")
    print(f"   Всего чаёв в базе: {Tea.objects.count()}")

if __name__ == '__main__':
    FILE_PATH = 'C:/Users/Amina/Desktop/BRUH/Напитки без кофеина.xlsx'
    import_teas_from_excel(FILE_PATH)