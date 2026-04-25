from django.db import models

import uuid
import qrcode
from io import BytesIO
from django.core.files import File
from django.db import models
from django.conf import settings

class Product(models.Model):
    name = models.CharField(max_length=255)
    brand = models.CharField(max_length=255)
    category = models.CharField(max_length=255)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    description = models.TextField()
    specs = models.JSONField(default=dict, blank=True)
    qr_code = models.CharField(max_length=255, unique=True, blank=True)
    qr_image = models.ImageField(upload_to='qrcodes/', blank=True, null=True)

    def save(self, *args, **kwargs):
        if not self.qr_code:
            self.qr_code = str(uuid.uuid4())
            
        if not self.qr_image:
            qr = qrcode.QRCode(
                version=1,
                error_correction=qrcode.constants.ERROR_CORRECT_L,
                box_size=10,
                border=4,
            )
            # The URL to the frontend product page
            qr.add_data(f"{settings.FRONTEND_URL}/product/{self.qr_code}")
            qr.make(fit=True)
            img = qr.make_image(fill_color="black", back_color="white")
            
            buffer = BytesIO()
            img.save(buffer, format="PNG")
            self.qr_image.save(f"{self.qr_code}.png", File(buffer), save=False)
            
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} ({self.brand})"
