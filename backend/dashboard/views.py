from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from products.models import Product
from billing.models import Wallet
from django.utils import timezone


class DashboardStatsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        product_count = Product.objects.filter(owner=user).count()
        qr_count = Product.objects.filter(owner=user).exclude(qr_image='').count()
        wallet, _ = Wallet.objects.get_or_create(user=user)

        return Response({
            'product_count': product_count,
            'qr_count': qr_count,
            'wallet_balance': str(wallet.balance),
            'wallet_currency': wallet.currency,
        })
