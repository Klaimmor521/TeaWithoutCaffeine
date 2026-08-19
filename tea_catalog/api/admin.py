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
    list_display = ('id', 'name', 'category', 'type', 'tone')
    list_filter = ('category', 'type', 'tone', 'origin')
    search_fields = ('name', 'description', 'effect', 'taste')
    fieldsets = (
        ('Основное', {
            'fields': ('name', 'description', 'effect', 'taste', 'age_for_drinking')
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
            'fields': ('category', 'type', 'tone', 'origin')
        }),
        ('Изображение', {
            'fields': ('image_url',)
        }),
    )