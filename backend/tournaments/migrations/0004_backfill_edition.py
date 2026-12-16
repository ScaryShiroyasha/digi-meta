from django.db import migrations


def assign_editions(apps, schema_editor):
    Tournament = apps.get_model("tournaments", "Tournament")
    Edition = apps.get_model("catalog", "Edition")

    # Las ediciones de la más nueva a la más antigua. Para cada torneo
    # buscamos la primera que ya había salido el día que se jugó.
    editions = list(Edition.objects.order_by("-release_date"))

    for tournament in Tournament.objects.filter(edition__isnull=True):
        edition = next((e for e in editions if e.release_date <= tournament.date), None)
        if edition is None:
            # Torneo anterior a BT-24: es mejor detener la migración
            # que dejar un dato inventado.
            raise RuntimeError(f"El torneo {tournament.pk} ({tournament.date}) es anterior a todas las ediciones.")
        tournament.edition = edition
        tournament.save(update_fields=["edition"])


class Migration(migrations.Migration):
    dependencies = [
        ("tournaments", "0003_tournament_edition"),  # ← la migración del Paso 1
        ("catalog", "0004_seed_editions"),            # ← las ediciones tienen que existir
    ]
    operations = [
        migrations.RunPython(assign_editions, migrations.RunPython.noop),
    ]