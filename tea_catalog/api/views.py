from rest_framework import generics
from .models import Tea
from .serializers import TeaSerializer

class TeaListAPIView(generics.ListAPIView):
    queryset = Tea.objects.all()
    serializer_class = TeaSerializer

class TeaDetailAPIView(generics.RetrieveAPIView):
    queryset = Tea.objects.all()
    serializer_class = TeaSerializer