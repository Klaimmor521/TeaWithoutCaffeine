from django.urls import path
from .views import TeaListAPIView, TeaDetailAPIView

urlpatterns = [
    path('teas/', TeaListAPIView.as_view(), name='tea-list'),
    path('teas/<int:pk>/', TeaDetailAPIView.as_view(), name='tea-detail'),
]