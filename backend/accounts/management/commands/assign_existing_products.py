"""
Management command: assign all existing ownerless products to the superuser.
Run once after migration: python manage.py assign_existing_products
"""

from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from products.models import Product


class Command(BaseCommand):
    help = "Assigns all existing products without an owner to the first superuser."

    def handle(self, *args, **options):
        superuser = User.objects.filter(is_superuser=True).first()
        if not superuser:
            self.stdout.write(self.style.ERROR("No superuser found. Create one first with 'createsuperuser'."))
            return

        updated = Product.objects.filter(owner__isnull=True).update(owner=superuser)
        self.stdout.write(
            self.style.SUCCESS(f"Assigned {updated} product(s) to superuser '{superuser.email}'.")
        )
