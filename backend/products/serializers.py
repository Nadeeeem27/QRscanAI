from rest_framework import serializers
from .models import Product


class ProductSerializer(serializers.ModelSerializer):
    """Full serializer for dashboard (authenticated owner use)."""
    qr_image_url = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = (
            'id', 'name', 'brand', 'category', 'sku',
            'price', 'description', 'specs',
            'qr_code', 'qr_image', 'qr_image_url',
            'created_at', 'updated_at',
        )
        read_only_fields = ('id', 'qr_code', 'qr_image', 'qr_image_url', 'created_at', 'updated_at')

    def get_qr_image_url(self, obj):
        request = self.context.get('request')
        if obj.qr_image and request:
            return request.build_absolute_uri(obj.qr_image.url)
        return None


class ProductPublicSerializer(serializers.ModelSerializer):
    """Minimal serializer for public QR scan endpoint — no owner data exposed."""
    class Meta:
        model = Product
        fields = ('id', 'name', 'brand', 'category', 'price', 'description', 'specs')
