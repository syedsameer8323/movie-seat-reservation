from django.urls import path
from django.http import JsonResponse
from booking import views as v
urlpatterns = [
    path("api/movies", v.movies),
    path("api/movies/<int:movie_id>/seats", v.seats),
    path("api/bookings", v.create_booking),
    path("api/bookings/<str:code>", v.booking_detail),
    path("api/users/<str:email>/bookings", v.user_bookings),
]
handler404 = lambda r, exception: JsonResponse({"error": "Resource not found."}, status=404)
handler500 = lambda r: JsonResponse({"error": "Server error. Please try again."}, status=500)
