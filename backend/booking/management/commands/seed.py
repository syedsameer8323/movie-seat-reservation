from datetime import timedelta
from django.core.management.base import BaseCommand
from django.utils import timezone
from booking.models import Movie, Seat

class Command(BaseCommand):
    def handle(self, *a, **k):
        now = timezone.localtime()
        for title, genre, mins, days, hour in [
            ("Devara", "Action drama", 176, 30, 18), ("The Last Lantern", "Fantasy adventure", 128, 31, 14),
            ("Monsoon Letters", "Romance", 117, 32, 21), ("Orbit Nine", "Science fiction", 141, 33, 19),
            ("Iron Valley", "Action thriller", 134, 30, 21), ("Laugh Track", "Comedy", 109, 31, 19),
            ("Midnight Metro", "Thriller", 122, 32, 16), ("Paper Kites", "Family drama", 104, 33, 11),
            ("Pushpa 2", "Action drama", 200, 34, 18),
            ("Kalki 2898 AD", "Science fiction", 181, 35, 19),
            ("RRR", "Action drama", 187, 36, 16),
            ("Interstellar", "Science fiction", 169, 37, 20),
            ("Inception", "Science fiction thriller", 148, 38, 14),
            ("Yesterday's Show", "Already started, booking closed", 100, -1, 18)]:
            m, _ = Movie.objects.get_or_create(title=title, defaults=dict(genre=genre, duration=mins,
                show_time=(now + timedelta(days=days)).replace(hour=hour, minute=0, second=0, microsecond=0)))
            for row in "ABCD":
                for n in range(1, 6):
                    Seat.objects.get_or_create(movie=m, number=f"{row}{n}")
