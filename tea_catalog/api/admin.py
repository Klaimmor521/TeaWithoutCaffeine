from django.contrib import admin
from .models import Category, Type, Tone, Origin, Tea

@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('id', 'title')
    search_fields = ('title',)

@admin.register(Type)
class TypeAdmin(admin.ModelAdmin):
    list_display = ('id', 'title')
    search_fields = ('title',)

@admin.register(Tone)
class ToneAdmin(admin.ModelAdmin):
    list_display = ('id', 'title')
    search_fields = ('title',)

@admin.register(Origin)
class OriginAdmin(admin.ModelAdmin):
    list_display = ('id', 'title')
    search_fields = ('title',)

@admin.register(Tea)
class TeaAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'min_age', 'category', 'type', 'tone', 'display_origins')
    list_filter = ('min_age', 'category', 'type', 'tone', 'origins')
    search_fields = ('name', 'description', 'effect', 'taste')
    fieldsets = (
        ('Основное', {
            'fields': ('name', 'description', 'effect', 'taste', 'age_for_drinking', 'min_age')
        }),
        ('Заваривание', {
            'fields': ('brew_time', 'water_temp', 'brewing_instruction')
        }),
        ('Хранение', {
            'fields': ('shelf_life', 'storage_conditions')
        }),
        ('Противопоказания', {
            'fields': ('contraindications',)
        }),
        ('Связи', {
            'fields': ('category', 'type', 'tone', 'origins')
        }),
        ('Изображение', {
            'fields': ('image_url',)
        }),
    )
    filter_horizontal = ('origins',)

    def display_origins(self, obj):
        return ", ".join([o.title for o in obj.origins.all()])
    display_origins.short_description = "Страны происхождения"