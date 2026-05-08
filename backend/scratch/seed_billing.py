import os
import django
from decimal import Decimal

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.contrib.auth.models import User
from billing.models import Wallet, Transaction, PricingConfig

def seed_billing():
    user = User.objects.filter(is_superuser=True).first()
    if not user:
        print("No superuser found. Run createsuperuser first.")
        return

    # Create Wallet if not exists
    wallet, created = Wallet.objects.get_or_create(user=user)
    if created or wallet.balance == 0:
        wallet.balance = Decimal('100.00')
        wallet.save()
        Transaction.objects.create(
            wallet=wallet,
            amount=Decimal('100.00'),
            transaction_type='credit',
            description='Initial seed balance'
        )
        print(f"Added INR 100.00 to {user.email}'s wallet.")

    # Create default PricingConfig if not exists
    if not PricingConfig.objects.exists():
        PricingConfig.objects.create(
            model_name='gemini-flash-latest',
            input_cost_per_1m=Decimal('0.10'),
            output_cost_per_1m=Decimal('0.40'),
            markup_percentage=Decimal('300.00')
        )
        print("Created default PricingConfig.")

if __name__ == "__main__":
    seed_billing()
