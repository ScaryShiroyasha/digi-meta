from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone

from catalog.models import Archetype, Store, Edition, Country
# Un torneo puede jugarse antes del lanzamiento de su edición (prereleases,
# atrasos), pero más de 90 días antes es casi seguro un error.
EDITION_EARLY_LIMIT_DAYS = 90

class Tournament(models.Model):
    # TextChoices = lista cerrada de opciones. Cada opción tiene dos partes:
    #   - el valor que se guarda en la BD ("evo_cup"): corto, sin espacios
    #     ni tildes, y no debería cambiar nunca;
    #   - la etiqueta que se muestra ("Evo-Cup"): esa sí puedes cambiarla
    #     cuando quieras sin tocar los datos.
    class EventType(models.TextChoices):
        STORE = "store", "Store Tournament"
        EVO_CUP = "evo_cup", "Evo-Cup"
        REGIONAL = "regional", "Regional"
        FINALS = "finals", "Finals"
        CASUAL = "casual", "Casual"
        REGULATION_BATTLE = "regulation_battle", "Regulation Battle"

    class Status(models.TextChoices):
        PENDING = "pending", "Pendiente"
        APPROVED = "approved", "Aprobado"
        REJECTED = "rejected", "Rechazado"

    # ForeignKey = "este torneo pertenece a UNA tienda". En la BD queda
    # como la columna store_id, que apunta al id de catalog_store.
    store = models.ForeignKey(
        Store,
        # on_delete: qué pasa con el torneo si alguien borra la tienda.
        # PROTECT = no deja borrar una tienda que tiene torneos. Para
        # "sacar" una tienda se usa is_active=False, y la historia no se pierde.
        on_delete=models.PROTECT,
        # related_name: el camino inverso. store.tournaments.all()
        # devuelve los torneos de una tienda.
        related_name="tournaments",
        verbose_name="tienda",
    )

    # settings.AUTH_USER_MODEL en vez de importar User directamente:
    # es la forma recomendada, porque funciona aunque algún día se
    # cambie el modelo de usuario.
    reporter = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        # SET_NULL = si se borra el usuario, el torneo se queda, pero
        # sin reportero. Requiere null=True (la columna acepta NULL).
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reported_tournaments",
        verbose_name="reportado por",
    )

    date = models.DateField("fecha")
    event_type = models.CharField("formato", max_length=20, choices=EventType.choices)
    participants = models.PositiveIntegerField("participantes")
    status = models.CharField(
        "estado", max_length=10, choices=Status.choices, default=Status.PENDING
    )
    edition = models.ForeignKey(
        Edition,
        on_delete=models.PROTECT,
        related_name="tournaments",
        verbose_name="edición"
    )

    country = models.ForeignKey(
        Country,
        on_delete=models.PROTECT,
        related_name="tournaments",
        verbose_name="país",
    )
    # auto_now_add: se llena solo al crear. auto_now: se actualiza en cada save().
    created_at = models.DateTimeField("creado", auto_now_add=True)
    updated_at = models.DateTimeField("actualizado", auto_now=True)

    class Meta:
        ordering = ["-date", "-id"]  # el "-" significa descendente: más recientes primero
        verbose_name = "torneo"
        verbose_name_plural = "torneos"
        constraints = [
            # CheckConstraint = una regla que Postgres revisa en CADA fila.
            # Q(...) es una condición: participants >= 4.
            models.CheckConstraint(
                condition=models.Q(participants__gte=4),
                name="tournament_min_participants",
            ),
        ]

    def edition_days_early(self):
        """Cuántos días antes del lanzamiento de su edición se jugó el torneo (0 si fue después)."""
        if not (self.edition_id and self.date):
            return 0
        # Restar dos fechas da un "timedelta"; .days es la diferencia en días.
        # Si el torneo fue después del lanzamiento, el resultado es negativo,
        # y max(..., 0) lo deja en 0.
        return max((self.edition.release_date - self.date).days, 0)

    def __str__(self):
        return f"{self.store} · {self.date:%d-%m-%Y} · {self.get_event_type_display()}"

    def clean(self):
        # clean() = validación en Python, antes de guardar. El admin la
        # llama solo. "Fecha no futura" no va como CheckConstraint porque
        # "hoy" cambia todos los días, y una regla de la BD tiene que dar
        # siempre el mismo resultado para la misma fila.
        if self.date and self.date > timezone.localdate():
            raise ValidationError({"date": "La fecha del torneo no puede ser futura."})
        days = self.edition_days_early()
        if days > EDITION_EARLY_LIMIT_DAYS:
            raise ValidationError({
                "edition": f"El torneo es {days} días anterior al lanzamiento de "
                           f"{self.edition.code}. ¿Elegiste la edición correcta?"
            })

    @property
    def edition_warning(self):
        days = self.edition_days_early()
        if 0 < days <= EDITION_EARLY_LIMIT_DAYS:
            return (f"El torneo se jugó {days} días antes del lanzamiento de "
                    f"{self.edition.code} (¿prerelease?).")
        return None
    
class Placement(models.Model):
    tournament = models.ForeignKey(
        Tournament,
        on_delete=models.CASCADE,
        related_name="placements",
        verbose_name="torneo",
    )
    position = models.PositiveSmallIntegerField("posición")
    player_name = models.CharField("nombre del jugador", max_length=100, blank=True)
    archetype = models.ForeignKey(
        Archetype,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="placements",
        verbose_name="arquetipo",
    )
    rogue_name = models.CharField("deck rogue", max_length=100, blank=True)
    decklist_url = models.URLField("URL de la decklist", blank=True)

    class Meta:
        ordering = ["tournament", "position"]
        verbose_name = "puesto"
        verbose_name_plural = "puestos"
        constraints = [
            models.UniqueConstraint(
                fields=["tournament", "position"],
                name="unique_position_per_tournament",
            ),
            models.CheckConstraint(
                condition=models.Q(position__gte=1) & models.Q(position__lte=16),
                name="placement_position_range",
            ),
            # O tiene arquetipo y no tiene rogue_name,
            # o no tiene arquetipo y SÍ tiene rogue_name. Nunca ambos, nunca ninguno.
            models.CheckConstraint(
                condition=(
                    models.Q(archetype__isnull=False, rogue_name="")
                    | (models.Q(archetype__isnull=True) & ~models.Q(rogue_name=""))
                ),
                name="placement_archetype_xor_rogue",
            ),
        ]

    @property
    def deck_name(self):
        if self.archetype:
            return self.archetype.name
        return self.rogue_name

    def __str__(self):
        return f"{self.position}° · {self.deck_name}"
