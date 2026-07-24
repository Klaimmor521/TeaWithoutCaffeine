from django.db import models

class Tea(models.Model):
    name = models.CharField(max_length=200, verbose_name="Название")
    category = models.CharField(max_length=100, verbose_name="Категория")
    origin = models.CharField(max_length=100, blank=True, verbose_name="Страна")
    description = models.TextField(blank=True, verbose_name="Описание")
    flavor_notes = models.CharField(max_length=200, blank=True, verbose_name="Вкусовые ноты")
    image_url = models.URLField(blank=True, verbose_name="URL картинки")
    
    def __str__(self):
        return self.name
    
    class Meta:
        verbose_name = "Чай"
        verbose_name_plural = "Чаи"