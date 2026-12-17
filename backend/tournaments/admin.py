from django.contrib import admin, messages

from .models import Placement, Tournament, Country


class PlacementInline(admin.TabularInline):
    # "Inline" = editar los puestos DENTRO de la página del torneo,
    # como una tabla, en vez de ir uno por uno a otra pantalla.
    model = Placement
    fields = ["position", "player_name", "archetype", "rogue_name", "decklist_url"]
    autocomplete_fields = ["archetype"]  # buscador en vez de una lista desplegable enorme
    ordering = ["position"]

    def get_extra(self, request, obj=None, **kwargs):
        # Torneo nuevo (obj es None): muestra 4 filas vacías (top 4).
        # Torneo existente: no agrega filas vacías.
        return 4 if obj is None else 0


@admin.register(Tournament)
class TournamentAdmin(admin.ModelAdmin):
    list_display = ["date", "store", "event_type", "participants", "status", "country"]
    list_filter = ["status", "event_type", "store", "country__region"]
    date_hierarchy = "date"  # navegación por año y mes arriba del listado
    autocomplete_fields = ["store"]
    inlines = [PlacementInline]
    actions = ["approve"]


    def save_model(self, request, obj, form, change):
        # El admin llama a save_model para guardar. Lo extendemos:
        # primero guarda como siempre (super), y después avisa si corresponde.
        super().save_model(request, obj, form, change)
        if obj.edition_warning:
            self.message_user(request, obj.edition_warning, level=messages.WARNING)

    def get_changeform_initial_data(self, request):
        initial = super().get_changeform_initial_data(request)
        chile = Country.objects.filter(code="CL").first()
        if chile:
            initial.setdefault("country", chile.pk)
        return initial
    
    @admin.action(description="Aprobar torneos seleccionados")
    def approve(self, request, queryset):
        # update() cambia todas las filas seleccionadas con UNA sola consulta SQL.
        updated = queryset.update(status=Tournament.Status.APPROVED)
        self.message_user(request, f"{updated} torneo(s) aprobado(s).")
