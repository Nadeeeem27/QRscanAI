from django.urls import path
from .views import ProductDetailView, ChatView, VoiceChatView

urlpatterns = [
    path('product/<str:qr_code>/', ProductDetailView.as_view(), name='product-detail'),
    path('chat/', ChatView.as_view(), name='chat'),
    path('chat/voice/', VoiceChatView.as_view(), name='voice-chat'),
]
