import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from products.models import Product

products = [
    {
        "name": "Sony WH-1000XM5",
        "brand": "Sony",
        "category": "Headphones",
        "price": 349.99,
        "description": "Industry-leading noise canceling headphones.",
        "specs": {"Type": "Over-Ear", "Battery": "30 Hours", "Bluetooth": "5.2"}
    },
    {
        "name": "Samsung Galaxy S24 Ultra",
        "brand": "Samsung",
        "category": "Smartphones",
        "price": 1299.00,
        "description": "The ultimate smartphone experience with AI built-in.",
        "specs": {"Screen": "6.8 inch AMOLED", "Storage": "512GB", "RAM": "12GB", "Camera": "200MP"}
    },
    {
        "name": "MacBook Pro 16-inch",
        "brand": "Apple",
        "category": "Laptops",
        "price": 2499.00,
        "description": "Supercharged by M3 Pro or M3 Max for massive performance.",
        "specs": {"Chip": "M3 Pro", "Storage": "512GB SSD", "RAM": "18GB", "Display": "16.2 inch Liquid Retina XDR"}
    }
]

for p in products:
    prod, created = Product.objects.get_or_create(name=p['name'], defaults=p)
    if created:
        print(f"Created {prod.name} with QR: {prod.qr_code}")
    else:
        print(f"Already exists: {prod.name}")
