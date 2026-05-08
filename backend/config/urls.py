from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    # Django admin (platform internal only)
    path("admin/", admin.site.urls),

    # Authentication
    path("api/auth/", include("accounts.urls")),

    # Products — public QR scan + dashboard CRUD
    path("api/", include("products.urls")),

    # Dashboard stats
    path("api/dashboard/", include("dashboard.urls")),

    # Wallet & billing
    path("api/wallet/", include("billing.urls")),

    # AI Services
    path("api/ai/", include("ai_services.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
