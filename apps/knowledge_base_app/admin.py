from django.contrib import admin
from .models import RAGDocument, RAGChunk

admin.site.register(RAGDocument)
admin.site.register(RAGChunk)
