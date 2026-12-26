from django.db import models

class Movie(models.Model):
    title = models.CharField(max_length=120, unique=True)
    genre = models.CharField(max_length=80)
    duration = models.PositiveIntegerField()
    show_time = models.DateTimeField()
    class Meta:
        db_table = "movies"

class User(models.Model):
    name = models.CharField(max_length=80)
    email = models.EmailField(unique=True)
    class Meta:
        db_table = "users"

class Seat(models.Model):
    movie = models.ForeignKey(Movie, models.CASCADE, related_name="seats")
    number = models.CharField(max_length=4)
    holder = models.ForeignKey("Booking", models.SET_NULL, null=True, blank=True, related_name="held")
    class Meta:
        db_table = "seats"
        constraints = [models.UniqueConstraint(fields=["movie", "number"], name="uniq_movie_seat")]

class Booking(models.Model):
    user = models.ForeignKey(User, models.PROTECT, related_name="bookings")
    movie = models.ForeignKey(Movie, models.PROTECT, related_name="bookings")
    seats = models.ManyToManyField(Seat, related_name="history")
    booking_date = models.DateTimeField(auto_now_add=True)
    subtotal = models.PositiveIntegerField()
    discount = models.DecimalField(max_digits=8, decimal_places=2)
    total = models.DecimalField(max_digits=8, decimal_places=2)
    status = models.CharField(max_length=10, default="CONFIRMED", choices=[("CONFIRMED", "CONFIRMED"), ("CANCELLED", "CANCELLED")])
    request_id = models.CharField(max_length=64, unique=True)
    class Meta:
        db_table = "bookings"
