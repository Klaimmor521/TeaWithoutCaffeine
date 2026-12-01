import os
import json
from pathlib import Path
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from api.models import Tea
from api.serializers import TeaSerializer

OUT = Path(__file__).resolve().parent / 'frontend' / 'public' / 'teas.json'

data = TeaSerializer(Tea.objects.all(), many=True).data
OUT.parent.mkdir(parents=True, exist_ok=True)
with open(OUT, 'w', encoding='utf-8') as f:
    json.dump(list(data), f, ensure_ascii=False, indent=2)

print(f'Готово: {len(data)} напитков -> {OUT}')