from django.contrib import admin
from .models import Tea

@admin.register(Tea)
class TeaAdmin(admin.ModelAdmin):
    list_display = ('name', 'category', 'origin')
    search_fields = ('name', 'category')