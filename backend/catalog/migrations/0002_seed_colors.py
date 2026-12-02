from django.db import migrations

COLORS = ["Red", "Blue", "Yellow", "Green", "Black", "Purple", "White"]


def create_colors(apps, schema_editor):
    # apps.get_model trae el modelo tal como era EN ESTA migración, no
    # como está hoy en models.py. Si importaras Color directamente y en
    # el futuro cambiaras el modelo, esta migración antigua se rompería.
    Color = apps.get_model("catalog", "Color")
    for name in COLORS:
        # get_or_create: si ya existe no lo duplica. Así la operación
        # se puede repetir sin problemas (es "idempotente").
        Color.objects.get_or_create(name=name)


def delete_colors(apps, schema_editor):
    # La operación inversa, para poder deshacer la migración.
    Color = apps.get_model("catalog", "Color")
    Color.objects.filter(name__in=COLORS).delete()


class Migration(migrations.Migration):
    dependencies = [("catalog", "0001_initial")]
    operations = [migrations.RunPython(create_colors, delete_colors)]