import json, re
from decimal import Decimal
from functools import wraps
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import transaction, IntegrityError
from django.http import JsonResponse
from django.utils import timezone
from .models import Movie, User, Seat, Booking

PRICE, MAX_SEATS, DISCOUNT_AT, RATE = 150, 6, 4, Decimal("0.15")

class ApiError(Exception):
    def __init__(self, message, status=400):
        self.message, self.status = message, status

def api(*methods):
    def deco(fn):
        @wraps(fn)
        def inner(request, *a, **k):
            if request.method not in methods:
                r = JsonResponse({"error": "Method not allowed."}, status=405)
                r["Allow"] = ", ".join(methods)
                return r
            try:
                return fn(request, *a, **k)
            except ApiError as e:
                return JsonResponse({"error": e.message}, status=e.status)
        return inner
    return deco

def movie_json(m):
    return {"id": m.id, "title": m.title, "genre": m.genre, "duration": m.duration,
            "show_time": m.show_time.isoformat(), "started": m.show_time <= timezone.now(),
            "available": m.seats.filter(holder__isnull=True).count()}

def booking_json(b):
    return {"booking_id": f"BK{1000 + b.id}", "user": {"name": b.user.name, "email": b.user.email},
            "movie": b.movie.title, "show_time": b.movie.show_time.isoformat(),
            "seats": sorted(s.number for s in b.seats.all()), "booking_date": b.booking_date.isoformat(),
            "ticket_price": b.subtotal, "discount": float(b.discount), "total": float(b.total), "status": b.status}

@api("GET")
def movies(request):
    return JsonResponse({"movies": [movie_json(m) for m in Movie.objects.order_by("show_time")]})

@api("GET")
def seats(request, movie_id):
    m = Movie.objects.filter(pk=movie_id).first()
    if not m:
        raise ApiError("Movie not found.", 404)
    rows = [{"number": s.number, "status": "BOOKED" if s.holder_id else "AVAILABLE"} for s in m.seats.order_by("number")]
    return JsonResponse({"movie": movie_json(m), "seats": rows,
                         "available_seats": [r["number"] for r in rows if r["status"] == "AVAILABLE"]})

def parse(request):
    try:
        d = json.loads(request.body)
        name, email, movie_id, nums, key = (d[k] for k in ("name", "email", "movie_id", "seats", "request_id"))
    except (ValueError, KeyError, TypeError):
        raise ApiError("Send JSON with name, email, movie_id, seats and request_id.")
    if not isinstance(name, str) or not 2 <= len(name.strip()) <= 80:
        raise ApiError("Name must be 2 to 80 characters.")
    try:
        if not isinstance(email, str) or len(email) > 254:
            raise ValidationError("bad")
        validate_email(email.strip())
    except ValidationError:
        raise ApiError("Enter a valid email address.")
    if type(movie_id) is not int or movie_id < 1:
        raise ApiError("movie_id must be a positive whole number.")
    if not isinstance(nums, list) or not nums or not all(isinstance(n, str) for n in nums):
        raise ApiError("Select at least one seat.")
    if len(set(nums)) != len(nums):
        raise ApiError("The same seat was listed twice.")
    if len(nums) > MAX_SEATS:
        raise ApiError(f"You can book at most {MAX_SEATS} seats in one booking.")
    if not isinstance(key, str) or not 8 <= len(key) <= 64:
        raise ApiError("request_id must be 8 to 64 characters.")
    return name.strip(), email.strip().lower(), movie_id, nums, key

def replay(key, email, movie_id, nums):
    b = Booking.objects.filter(request_id=key).first()
    if not b:
        return None
    if (b.user.email, b.movie_id, {s.number for s in b.seats.all()}) != (email, movie_id, set(nums)):
        raise ApiError("This request_id was already used for a different booking.", 409)
    return JsonResponse({"message": "Booking already created.", "booking": booking_json(b)})

@api("POST")
def create_booking(request):
    name, email, movie_id, nums, key = parse(request)
    if old := replay(key, email, movie_id, nums):
        return old
    movie = Movie.objects.filter(pk=movie_id).first()
    if not movie:
        raise ApiError("Movie not found.", 404)
    if movie.show_time <= timezone.now():
        raise ApiError("This show has already started. Booking is closed.", 409)
    chosen = list(Seat.objects.filter(movie=movie, number__in=nums))
    if len(chosen) != len(nums):
        raise ApiError("One or more seats do not exist for this movie.")
    subtotal = PRICE * len(chosen)
    discount = subtotal * RATE if len(chosen) >= DISCOUNT_AT else Decimal(0)
    user, _ = User.objects.get_or_create(email=email, defaults={"name": name})
    try:
        with transaction.atomic():
            b = Booking.objects.create(user=user, movie=movie, request_id=key, subtotal=subtotal,
                                       discount=discount, total=subtotal - discount)
            # Atomic claim: only seats that are still free get updated. All or nothing.
            claimed = Seat.objects.filter(id__in=[s.id for s in chosen], holder__isnull=True).update(holder=b)
            if claimed != len(chosen):
                raise ApiError("One or more seats have just been booked. Pick different seats.", 409)
            b.seats.set(chosen)
    except (IntegrityError, ApiError):
        if old := replay(key, email, movie_id, nums):
            return old
        raise
    return JsonResponse({"message": "Booking confirmed.", "booking": booking_json(b)}, status=201)

def find(code):
    match = re.fullmatch(r"BK(\d{4,12})", code.upper())
    if not match:
        raise ApiError("Invalid booking ID format. Example: BK1001.")
    b = Booking.objects.filter(pk=int(match[1]) - 1000).first()
    if not b:
        raise ApiError("Booking not found.", 404)
    return b

@api("GET", "DELETE")
def booking_detail(request, code):
    b = find(code)
    if request.method == "GET":
        return JsonResponse({"booking": booking_json(b)})
    with transaction.atomic():
        if not Booking.objects.filter(pk=b.pk, status="CONFIRMED").update(status="CANCELLED"):
            raise ApiError("This booking is already cancelled.", 409)
        Seat.objects.filter(holder=b).update(holder=None)
    b.refresh_from_db()
    return JsonResponse({"message": "Booking cancelled. Seats released.", "booking": booking_json(b)})

@api("GET")
def user_bookings(request, email):
    user = User.objects.filter(email=email.lower()).first()
    if not user:
        raise ApiError("No user found with this email.", 404)
    return JsonResponse({"bookings": [booking_json(b) for b in user.bookings.order_by("-id")]})
