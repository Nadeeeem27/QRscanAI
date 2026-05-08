from django.db import models
from django.conf import settings

class AIUsageLog(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='ai_usage_logs'
    )
    request_type = models.CharField(max_length=50) # 'text_chat', 'voice_chat', 'description'
    input_tokens = models.IntegerField(default=0)
    output_tokens = models.IntegerField(default=0)
    gemini_cost = models.DecimalField(max_digits=12, decimal_places=8, default=0)
    platform_charge = models.DecimalField(max_digits=10, decimal_places=4, default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.email} — {self.request_type} — {self.created_at}"
