from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticatedOrReadOnly
from rest_framework.response import Response
from .services.load_balancer_agent import LoadBalancerAgent
from .serializers import RoutingRequestSerializer
from .models import RoutingRequest

agent = LoadBalancerAgent()

@api_view(["POST"])
@permission_classes([IsAuthenticatedOrReadOnly])
def route_query(request):
    """
    POST /api/load-balancer/route/
    Accepts user text prompt and returns the matching routed specialist agent.
    """
    query = request.data.get("query")
    if not query:
        return Response(
            {"detail": "Parameter 'query' is required in the body."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        routing_decision = agent.route_query(request.user, query)
        return Response(routing_decision, status=status.HTTP_200_OK)
    except Exception as e:
        return Response(
            {"detail": f"Routing error: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(["GET"])
@permission_classes([IsAuthenticatedOrReadOnly])
def get_routing_history(request):
    """
    GET /api/load-balancer/history/
    Retrieves all routing request audit logs.
    """
    try:
        logs = RoutingRequest.objects.all().order_by("-created_at")[:50]
        serializer = RoutingRequestSerializer(logs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)
    except Exception as e:
        return Response(
            {"detail": f"Failed to retrieve history logs: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
