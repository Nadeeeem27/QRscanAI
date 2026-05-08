from django.urls import path
from .views import (
    ProductDetailPublicView, ChatView, VoiceChatView,
    ProductListCreateView, ProductRetrieveUpdateDestroyView,
    ProductRegenerateQRView,
)

urlpatterns = [
    # ── Public (QR scan page) ──────────────────────────────────
    path('product/<str:qr_code>/', ProductDetailPublicView.as_view(), name='product-public-detail'),
    path('chat/', ChatView.as_view(), name='chat'),
    path('chat/voice/', VoiceChatView.as_view(), name='voice-chat'),

    # ── Dashboard (JWT required) ───────────────────────────────
    path('products/', ProductListCreateView.as_view(), name='product-list-create'),
    path('products/<int:pk>/', ProductRetrieveUpdateDestroyView.as_view(), name='product-detail'),
    path('products/<int:pk>/regenerate-qr/', ProductRegenerateQRView.as_view(), name='product-regenerate-qr'),
]
