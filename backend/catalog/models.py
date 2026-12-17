from django.db import models
from django.db.models.functions import Lower


class Store(models.Model):
    # CharField = texto corto (VARCHAR). El primer argumento es el nombre
    # que se muestra en el admin; max_length es obligatorio.
    name = models.CharField("nombre", max_length=100)

    # blank=True: el campo puede quedar vacío en los formularios.
    city = models.CharField("ciudad", max_length=100, blank=True)

    # BooleanField = verdadero/falso. Sirve para "desactivar" una tienda
    # sin borrarla: si la borras, se pierden o rompen sus torneos.
    is_active = models.BooleanField("activo", default=True)

    # No hace falta declarar "id": Django crea solo una clave primaria
    # que se autoincrementa.

    class Meta:
        # Meta = configuración de la tabla, no columnas.
        ordering = ["name"]  # orden por defecto de las consultas
        verbose_name = "tienda"
        verbose_name_plural = "tiendas"
        constraints = [
            # Esta regla es la lección de v1: "Magic Sur" y "magic sur"
            # NO pueden ser dos tiendas. Con unique=True, Postgres
            # distingue mayúsculas, así que no bastaría. Esta restricción
            # compara los nombres pasados a minúsculas (Lower).
            models.UniqueConstraint(Lower("name"), name="unique_store_name_ci"),
        ]

    def __str__(self):
        # Cómo se muestra el objeto en el admin y en la consola.
        return self.name


class Color(models.Model):
    # unique=True basta aquí: los colores los cargamos nosotros
    # (Paso 4) y siempre con el mismo formato.
    name = models.CharField("nombre", max_length=20, unique=True)

    class Meta:
        ordering = ["id"]
        verbose_name = "color"
        verbose_name_plural = "colores"

    def __str__(self):
        return self.name

class Edition(models.Model):
    code = models.CharField("código", max_length=20, unique=True)
    name = models.CharField("nombre", max_length=100, unique=True)
    slug = models.SlugField("slug", max_length=20, unique=True)
    release_date = models.DateField("fecha de lanzamiento")
    class Meta:
        ordering = ["-release_date"]
        verbose_name = "edición"
        verbose_name_plural = "ediciones"

    def __str__(self):
        return f"{self.code} {self.name}"

    @classmethod
    def for_date(cls, day):
        """La edición vigente en esa fecha: la última que ya había salido."""
        return cls.objects.filter(release_date__lte=day).order_by("-release_date").first()

class Archetype(models.Model):
    name = models.CharField("nombre", max_length=100, unique=True)
    slug = models.SlugField("slug", max_length=100, unique=True)
    colors = models.ManyToManyField(Color,verbose_name="colores", related_name="archetypes")
    is_active = models.BooleanField("activo", default=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "arquetipo"
        verbose_name_plural = "arquetipos"
        constraints = [
            models.UniqueConstraint(Lower("name"), name="unique_archetype_name_ci"),
        ]

    def __str__(self):
        return self.name
    
    @property
    def category_color(self):
        n = self.colors.count()
        if n == 0:
            return "Sin color"
        if n == 1:
            return "Mono"
        if n == 2:
            return "Dual"
        return "Multicolor"


class Country(models.Model):
    class Region(models.TextChoices):
        SOUTH_AMERICA = "south_america", "América del Sur"
        NORTH_AMERICA = "north_america", "América del Norte y Central"
        EUROPE = "europe", "Europa"
        ASIA = "asia", "Asia"
        OCEANIA = "oceania", "Oceanía"
        AFRICA = "africa", "África"

    code = models.CharField("código", max_length=2, unique=True)
    name = models.CharField("nombre", max_length=100, unique=True)
    region = models.CharField("región", max_length=20, choices=Region.choices)

    class Meta:
        ordering = ["name"]
        verbose_name = "país"
        verbose_name_plural = "países"

    def __str__(self):
        return self.name
    