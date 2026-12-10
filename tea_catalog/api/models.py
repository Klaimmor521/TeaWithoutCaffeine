from django.db import models

class Category(models.Model):
    title = models.CharField(max_length=100, unique=True)
    def __str__(self):
        return self.title

class Type(models.Model):
    title = models.CharField(max_length=100, unique=True)
    def __str__(self):
        return self.title

class Tone(models.Model):
    title = models.CharField(max_length=50, unique=True)
    def __str__(self):
        return self.title

class Origin(models.Model):
    title = models.CharField(max_length=100, unique=True)
    def __str__(self):
        return self.title

class Tea(models.Model):
    name = models.CharField(max_length=200, verbose_name="Название")
    description = models.TextField(blank=True, verbose_name="Заметка / Описание")
    effect = models.TextField(blank=True, verbose_name="Эффект")
    taste = models.CharField(max_length=200, blank=True, verbose_name="Вкус")
    
    # Поля с правильными типами
    brew_time = models.CharField(max_length=50, blank=True, verbose_name="Время заваривания")
    water_temp = models.CharField(max_length=50, blank=True, verbose_name="Температура воды")
    age_for_drinking = models.CharField(max_length=100, blank=True, verbose_name="Рекомендуемый возраст (текст)")
    min_age = models.PositiveSmallIntegerField(null=True, blank=True, verbose_name="Минимальный возраст (лет)")
    brewing_instruction = models.TextField(blank=True, verbose_name="Инструкция")
    shelf_life = models.CharField(max_length=100, blank=True, verbose_name="Срок годности")
    storage_conditions = models.TextField(blank=True, verbose_name="Условия хранения")
    contraindications = models.TextField(blank=True, verbose_name="Противопоказания")
    image_url = models.CharField(max_length=300, blank=True, verbose_name="Изображение (путь или ссылка)")
    
    # Внешние ключи
    category = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, related_name='teas', verbose_name="Категория")
    type = models.ForeignKey(Type, on_delete=models.SET_NULL, null=True, related_name='teas', verbose_name="Тип")
    tone = models.ForeignKey(Tone, on_delete=models.SET_NULL, null=True, related_name='teas', verbose_name="Тонус")
    origins = models.ManyToManyField('Origin', related_name='teas', blank=True, verbose_name="Страны происхождения")

    def __str__(self):
        return self.name

    class Meta:
        verbose_name = "Чай"
        verbose_name_plural = "Чаи"