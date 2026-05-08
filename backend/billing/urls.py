from django.urls import path
from .views import WalletView, TransactionListView, BillingUsageView

urlpatterns = [
    path('', WalletView.as_view(), name='wallet'),
    path('transactions/', TransactionListView.as_view(), name='wallet-transactions'),
    path('usage/', BillingUsageView.as_view(), name='billing-usage'),
]
