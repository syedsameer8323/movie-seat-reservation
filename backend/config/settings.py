import os, pymysql
pymysql.install_as_MySQLdb()
env = os.environ.get
SECRET_KEY = env("SECRET_KEY", "dev-only-key")
DEBUG = env("DEBUG", "0") == "1"
ALLOWED_HOSTS = env("ALLOWED_HOSTS", "*").split(",")
INSTALLED_APPS = ["booking"]
MIDDLEWARE = ["django.middleware.common.CommonMiddleware"]
ROOT_URLCONF = "config.urls"
APPEND_SLASH = False
USE_TZ = True
TIME_ZONE = "Asia/Kolkata"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
DATABASES = {"default": {
    "ENGINE": "django.db.backends.mysql",
    "NAME": env("DB_NAME", "cinema"), "USER": env("DB_USER", "root"),
    "PASSWORD": env("DB_PASSWORD", ""), "HOST": env("DB_HOST", "127.0.0.1"),
    "PORT": env("DB_PORT", "3307"),
    "OPTIONS": {"ssl": {"check_hostname": False}} if env("DB_SSL") == "1" else {},
}}
