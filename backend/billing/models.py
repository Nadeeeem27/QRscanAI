from django.db import models
from django.conf import settings


class Wallet(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='wallet'
    )
    balance = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    currency = models.CharField(max_length=3, default='INR')
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.user.email} — {self.balance} {self.currency}"


class Transaction(models.Model):
    TYPES = [
        ('credit', 'Credit'),
        ('debit', 'Debit'),
    ]
    wallet = models.ForeignKey(Wallet, on_delete=models.CASCADE, related_name='transactions')
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    transaction_type = models.CharField(max_length=10, choices=TYPES)
    description = models.CharField(max_length=255)
    reference = models.CharField(max_length=100, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.transaction_type}: {self.amount} — {self.wallet.user.email}"


class PricingConfig(models.Model):
    model_name = models.CharField(max_length=100, default='gemini-flash-latest')
    input_cost_per_1m = models.DecimalField(max_digits=10, decimal_places=6, default=0.100000)
    output_cost_per_1m = models.DecimalField(max_digits=10, decimal_places=6, default=0.400000)
    markup_percentage = models.DecimalField(max_digits=5, decimal_places=2, default=300.00)
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = 'Pricing Config'

    def __str__(self):
        return f"{self.model_name} — {self.markup_percentage}% markup"
