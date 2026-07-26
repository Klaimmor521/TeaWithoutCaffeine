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
    description = models.TextField(blank=True, verbose_name="Описание")
    effect = models.TextField(blank=True, verbose_name="Эффект на организм")
    brew_time = models.PositiveIntegerField(null=True, blank=True, verbose_name="Время заваривания (сек)")
    water_temp = models.PositiveIntegerField(null=True, blank=True, verbose_name="Температура воды (°C)")
    taste = models.CharField(max_length=200, blank=True, verbose_name="Вкус")
    age_for_drinking = models.CharField(max_length=100, blank=True, verbose_name="Рекомендуемый возраст")
    brewing_instruction = models.TextField(blank=True, verbose_name="Инструкция по завариванию")
    image_url = models.URLField(blank=True, verbose_name="Ссылка на изображение")
    shelf_life = models.CharField(max_length=100, blank=True, verbose_name="Срок годности")
    storage_conditions = models.CharField(max_length=255, blank=True, verbose_name="Условия хранения")

    # Внешние ключи
    category = models.ForeignKey(
        Category,
        on_delete=models.SET_NULL,
        null=True,
        related_name='teas',
        verbose_name="Категория"
    )
    type = models.ForeignKey(
        Type,
        on_delete=models.SET_NULL,
        null=True,
        related_name='teas',
        verbose_name="Тип"
    )
    tone = models.ForeignKey(
        Tone,
        on_delete=models.SET_NULL,
        null=True,
        related_name='teas',
        verbose_name="Тонус"
    )
    origin = models.ForeignKey(
        Origin,
        on_delete=models.SET_NULL,
        null=True,
        related_name='teas',
        verbose_name="Страна происхождения"
    )

    def __str__(self):
        return self.name

    class Meta:
        verbose_name = "Чай"
        verbose_name_plural = "Чаи"