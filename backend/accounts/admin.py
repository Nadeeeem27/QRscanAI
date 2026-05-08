from django.contrib import admin
from django.contrib.auth.models import User
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import CustomerProfile


class CustomerProfileInline(admin.StackedInline):
    model = CustomerProfile
    can_delete = False
    verbose_name_plural = 'Profile'


class UserAdmin(BaseUserAdmin):
    inlines = (CustomerProfileInline,)
    list_display = ('email', 'first_name', 'last_name', 'get_company', 'is_staff', 'date_joined')

    @admin.display(description='Company')
    def get_company(self, obj):
        return getattr(obj.profile, 'company_name', '-') if hasattr(obj, 'profile') else '-'


admin.site.unregister(User)
admin.site.register(User, UserAdmin)
admin.site.register(CustomerProfile)
