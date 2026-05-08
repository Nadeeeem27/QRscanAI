from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from .models import Wallet, Transaction
from .serializers import WalletSerializer, TransactionSerializer
from ai_services.models import AIUsageLog
from django.db.models import Sum, Count

class WalletView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        wallet, _ = Wallet.objects.get_or_create(user=request.user)
        serializer = WalletSerializer(wallet)
        return Response(serializer.data)


class TransactionListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        wallet, _ = Wallet.objects.get_or_create(user=request.user)
        transactions = wallet.transactions.all()[:50]
        serializer = TransactionSerializer(transactions, many=True)
        return Response(serializer.data)


class BillingUsageView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        logs = AIUsageLog.objects.filter(user=request.user).order_by('-created_at')
        
        stats = logs.aggregate(
            total_tokens_in=Sum('input_tokens'),
            total_tokens_out=Sum('output_tokens'),
            total_charge=Sum('platform_charge'),
            count=Count('id')
        )
        
        log_data = [{
            'id': l.id,
            'request_type': l.request_type,
            'input_tokens': l.input_tokens,
            'output_tokens': l.output_tokens,
            'platform_charge': str(l.platform_charge),
            'created_at': l.created_at
        } for l in logs[:100]]
        
        return Response({
            'stats': {
                'total_tokens': (stats['total_tokens_in'] or 0) + (stats['total_tokens_out'] or 0),
                'total_charge': float(stats['total_charge'] or 0),
                'requests': stats['count'] or 0
            },
            'logs': log_data
        })
