"""Concurrent booking proof: python race_test.py [API_URL] [movie_id] [seat]"""
import json, sys, uuid, urllib.request as u
from concurrent.futures import ThreadPoolExecutor
url, movie, seat = (sys.argv[1:] + ["http://127.0.0.1:8000", "2", "D5"][len(sys.argv) - 1:])[:3]
def book(i):
    body = {"name": f"User {i}", "email": f"user{i}@test.com", "movie_id": int(movie), "seats": [seat], "request_id": str(uuid.uuid4())}
    try:
        return u.urlopen(u.Request(url + "/api/bookings", json.dumps(body).encode(), {"Content-Type": "application/json"})).status
    except u.HTTPError as e:
        return e.code
print(sorted(ThreadPoolExecutor(5).map(book, range(5))), "expected [201, 409, 409, 409, 409]")
