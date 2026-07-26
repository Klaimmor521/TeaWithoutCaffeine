from rest_framework import serializers
from .models import Category, Type, Tone, Origin, Tea

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = '__all__'

class TypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Type
        fields = '__all__'

class ToneSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tone
        fields = '__all__'

class OriginSerializer(serializers.ModelSerializer):
    class Meta:
        model = Origin
        fields = '__all__'

class TeaSerializer(serializers.ModelSerializer):
    # Вложенные объекты для чтения (по желанию)
    category = CategorySerializer(read_only=True)
    type = TypeSerializer(read_only=True)
    tone = ToneSerializer(read_only=True)
    origin = OriginSerializer(read_only=True)

    class Meta:
        model = Tea
        fields = '__all__'