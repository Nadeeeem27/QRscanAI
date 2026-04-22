from django.contrib import admin

from .models import Product

@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ('name', 'brand', 'price', 'qr_code')
    search_fields = ('name', 'brand', 'qr_code')
    readonly_fields = ('qr_code', 'qr_image')
