from django.db import models


class RAGDocument(models.Model):
    filename = models.CharField(max_length=512)
    source_type = models.CharField(max_length=128)
    file_hash = models.CharField(max_length=64, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [("filename", "source_type")]

    def __str__(self):
        return f"{self.source_type}/{self.filename}"


class RAGChunk(models.Model):
    document = models.ForeignKey(RAGDocument, on_delete=models.CASCADE, related_name="chunks")
    text = models.TextField()
    chunk_index = models.PositiveIntegerField()
    embedding = models.JSONField(default=list)
    metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["chunk_index"]

    def __str__(self):
        return f"{self.document} – chunk {self.chunk_index}"
