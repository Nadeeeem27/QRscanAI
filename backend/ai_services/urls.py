from django.urls import path
from .views import AIDescriptionView

urlpatterns = [
    path('generate-description/', AIDescriptionView.as_view(), name='ai-generate-description'),
]
