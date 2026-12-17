from django.contrib import admin

from .models import Archetype, Color, Store, Edition, Country


@admin.register(Store)
class StoreAdmin(admin.ModelAdmin):
    list_display = ["name", "city", "is_active"]  # columnas del listado
    list_filter = ["is_active", "city"]  # filtros del costado
    search_fields = ["name", "city"]  # buscador


@admin.register(Color)
class ColorAdmin(admin.ModelAdmin):
    # Los colores son fijos: se pueden ver, pero no crear, editar ni borrar.
    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Archetype)
class ArchetypeAdmin(admin.ModelAdmin):
    list_display = ["name", "category_color", "is_active"]
    list_filter = ["is_active", "colors"]
    search_fields = ["name"]
    prepopulated_fields = {"slug": ["name"]}  # llena el slug mientras escribes el nombre
    filter_horizontal = ["colors"]  # selector cómodo para la relación muchos a muchos

@admin.register(Edition)
class EditionAdmin(admin.ModelAdmin):
    list_display = ["code", "name", "slug", "release_date"]
    prepopulated_fields = {"slug": ["code"]}

@admin.register(Country)
class CountryAdmin(admin.ModelAdmin):
    list_display = ["code", "name", "region"]
    list_filter = ["region"]
    search_fields = ["name", "code"]