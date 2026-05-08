from decimal import Decimal
from django.db import transaction
from .models import Wallet, Transaction, PricingConfig

class InsufficientBalanceError(Exception):
    pass

def deduct_ai_usage(user, input_tokens, output_tokens, request_type='ai_usage'):
    """
    Calculates cost based on PricingConfig, deducts from user wallet, 
    and records the transaction.
    """
    with transaction.atomic():
        # 1. Get Wallet
        wallet, _ = Wallet.objects.get_or_create(user=user)
        
        # 2. Get active PricingConfig (or use defaults)
        config = PricingConfig.objects.filter(is_active=True).first()
        
        input_price = Decimal('0.10') / Decimal('1000000') # default $0.10 per 1M
        output_price = Decimal('0.40') / Decimal('1000000') # default $0.40 per 1M
        markup = Decimal('300.00') # 300% markup
        
        if config:
            input_price = config.input_cost_per_1m / Decimal('1000000')
            output_price = config.output_cost_per_1m / Decimal('1000000')
            markup = config.markup_percentage

        # 3. Calculate Cost (in USD, then converted to wallet currency - assuming 1 USD = 83 INR for now if not configured)
        # Note: In a real system, you'd use a live exchange rate or keep everything in one currency.
        # Here we'll assume the prices in PricingConfig are already relative to the wallet currency 
        # or we apply a conversion factor. For simplicity, let's assume PricingConfig rates 
        # are in the wallet's currency (e.g. INR per 1M tokens).
        
        raw_cost = (Decimal(input_tokens) * input_price) + (Decimal(output_tokens) * output_price)
        final_charge = raw_cost * (markup / Decimal('100'))
        
        # Ensure we charge at least a tiny amount if tokens were used
        if final_charge == 0 and (input_tokens > 0 or output_tokens > 0):
            final_charge = Decimal('0.01')

        # 4. Check Balance
        if wallet.balance < final_charge:
            raise InsufficientBalanceError(f"Insufficient balance. Required: {final_charge}, Available: {wallet.balance}")

        # 5. Deduct and Log
        wallet.balance -= final_charge
        wallet.save()

        Transaction.objects.create(
            wallet=wallet,
            amount=final_charge,
            transaction_type='debit',
            description=f"AI Usage: {request_type} ({input_tokens} in, {output_tokens} out tokens)",
        )

        return final_charge
