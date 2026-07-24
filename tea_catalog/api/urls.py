from django.urls import path
from .views import TeaListAPIView

urlpatterns = [
    path('teas/', TeaListAPIView.as_view(), name='tea-list'),
]