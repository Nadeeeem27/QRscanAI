from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import CustomerProfile


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    password2 = serializers.CharField(write_only=True, required=True)
    company_name = serializers.CharField(required=True, max_length=255)
    first_name = serializers.CharField(required=False, default='', max_length=150)
    last_name = serializers.CharField(required=False, default='', max_length=150)

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("This email is already registered.")
        return value.lower()

    def validate(self, attrs):
        if attrs['password'] != attrs['password2']:
            raise serializers.ValidationError({"password": "Passwords do not match."})
        return attrs

    def create(self, validated_data):
        company_name = validated_data.pop('company_name')
        validated_data.pop('password2')
        email = validated_data['email']
        user = User.objects.create_user(
            username=email,
            email=email,
            password=validated_data['password'],
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', ''),
        )
        # The CustomerProfile is created via signals; we just need to update the company_name
        profile = user.profile
        profile.company_name = company_name
        profile.save()
        return user


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Accept 'email' field instead of 'username'
        self.fields['email'] = serializers.EmailField()
        self.fields.pop('username', None)

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['email'] = user.email
        token['company_name'] = getattr(getattr(user, 'profile', None), 'company_name', '')
        return token

    def validate(self, attrs):
        email = attrs.pop('email', '').lower()
        try:
            user = User.objects.get(email=email)
            attrs['username'] = user.username
        except User.DoesNotExist:
            attrs['username'] = email
        data = super().validate(attrs)
        data['email'] = self.user.email
        data['company_name'] = getattr(getattr(self.user, 'profile', None), 'company_name', '')
        return data


class UserProfileSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source='profile.company_name', required=False)
    phone = serializers.CharField(source='profile.phone', required=False, allow_blank=True)
    subscription_status = serializers.CharField(source='profile.subscription_status', read_only=True)

    class Meta:
        model = User
        fields = ('id', 'email', 'first_name', 'last_name', 'company_name', 'phone', 'subscription_status', 'date_joined')
        read_only_fields = ('email', 'date_joined', 'id')

    def update(self, instance, validated_data):
        profile_data = validated_data.pop('profile', {})
        instance.first_name = validated_data.get('first_name', instance.first_name)
        instance.last_name = validated_data.get('last_name', instance.last_name)
        instance.save()
        profile = instance.profile
        if 'company_name' in profile_data:
            profile.company_name = profile_data['company_name']
        if 'phone' in profile_data:
            profile.phone = profile_data['phone']
        profile.save()
        return instance


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True, validators=[validate_password])
