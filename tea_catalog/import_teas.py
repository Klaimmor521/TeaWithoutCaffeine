import pandas as pd
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from api.models import Category, Type, Tone, Origin, Tea

def import_teas_from_excel(file_path):
    """
    Импорт чаёв из Excel-файла в базу данных.
    Ожидается, что файл содержит колонки:
    Название, Кофеин, Категория, Тип, Вкус, Тонус, Эффект, Заметка
    """
    
    df = pd.read_excel(file_path)
    
    default_origin, _ = Origin.objects.get_or_create(title='Не указано')
    
    total = 0
    created = 0
    skipped = 0
    
    for index, row in df.iterrows():
        name = row.get('Название')
        if pd.isna(name) or not str(name).strip():
            print(f"⚠️ Строка {index+2}: пропущена (нет названия)")
            skipped += 1
            continue
        
        category_title = row.get('Категория')
        if pd.isna(category_title):
            category_title = 'Чай'
        category, _ = Category.objects.get_or_create(title=category_title.strip())
        
        type_title = row.get('Тип')
        if pd.isna(type_title):
            type_title = 'Другое'
        type_obj, _ = Type.objects.get_or_create(title=type_title.strip())
        
        tone_title = row.get('Тонус')
        if pd.isna(tone_title):
            tone_title = 'Нейтрально'
        tone, _ = Tone.objects.get_or_create(title=tone_title.strip())
        
        tea = Tea(
            name=name.strip(),
            description=row.get('Заметка', '').strip() if pd.notna(row.get('Заметка')) else '',
            effect=row.get('Эффект', '').strip() if pd.notna(row.get('Эффект')) else '',
            taste=row.get('Вкус', '').strip() if pd.notna(row.get('Вкус')) else '',
            brew_time=None,
            water_temp=None,
            age_for_drinking='',
            brewing_instruction='',
            image_url='',
            shelf_life='',
            storage_conditions='',
            category=category,
            type=type_obj,
            tone=tone,
            origin=default_origin,
        )
        tea.save()
        created += 1
        total += 1
        print(f"✅ {created}. Импортирован: {tea.name}")
    
    print(f"\n📊 Итог:")
    print(f"   Всего строк в Excel: {len(df)}")
    print(f"   Создано чаёв: {created}")
    print(f"   Пропущено (без названия): {skipped}")
    print(f"   Всего чаёв в базе: {Tea.objects.count()}")

if __name__ == '__main__':
    FILE_PATH = 'C:/Users/Amina/Desktop/BRUH/Напитки без кофеина.xlsx'
    import_teas_from_excel(FILE_PATH)