import logging
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from .models import Resume, ResumeAnalysis, SkillGap
from .serializers import ResumeSerializer, ResumeAnalysisSerializer
from .services.resume_agent import ResumeAgent
from core.rag.retriever import RAGRetriever

logger = logging.getLogger(__name__)

# Instantiate the service agent
agent = ResumeAgent()

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def upload_resume(request):
    """
    POST /api/resume/upload/
    Uploads a resume file and registers it to the authenticated user.
    Replaces any previous uploads for this user to keep it clean.
    """
    if "file" not in request.FILES:
        return Response({"detail": "No file was uploaded. Use 'file' parameter key."}, status=status.HTTP_400_BAD_REQUEST)

    file_obj = request.FILES["file"]
    if file_obj.size == 0:
        return Response({"detail": "Uploaded file is empty (0 bytes)."}, status=status.HTTP_400_BAD_REQUEST)
    
    # Restrict file extension check
    name = file_obj.name.lower()
    if not (name.endswith(".pdf") or name.endswith(".docx") or name.endswith(".txt")):
        return Response({"detail": "Unsupported file format. Please upload PDF, DOCX, or TXT."}, status=status.HTTP_400_BAD_REQUEST)

    # Delete existing resumes for this user (acting as a replacement/OneToOne behavior)
    Resume.objects.filter(user=request.user).delete()

    resume = Resume.objects.create(
        user=request.user,
        file=file_obj
    )

    # Extract and cache resume text on upload
    try:
        extracted_text = agent.parse_resume(resume.file.path)
    except Exception:
        try:
            resume.file.open("rb")
            extracted_text = agent.parse_resume(resume.file)
        except Exception as ex:
            resume.delete()
            return Response({"detail": f"Failed to parse uploaded resume: {ex}"}, status=status.HTTP_400_BAD_REQUEST)

    if not extracted_text:
        resume.delete()
        return Response({"detail": "Extracted text is empty. Make sure the document is readable and not scanned image."}, status=status.HTTP_422_UNPROCESSABLE_ENTITY)

    resume.extracted_text = extracted_text
    resume.save()

    serializer = ResumeSerializer(resume)
    return Response(serializer.data, status=status.HTTP_201_CREATED)

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def analyze_resume(request):
    """
    POST /api/resume/analyze/
    Parses and evaluates the user's latest uploaded resume text.
    """
    try:
        try:
            resume = Resume.objects.filter(user=request.user).latest("uploaded_at")
        except Resume.DoesNotExist:
            return Response({"detail": "No resume found. Please upload a resume first."}, status=status.HTTP_422_UNPROCESSABLE_ENTITY)

        # Determine target role
        target_role = request.data.get("target_role")
        if not target_role:
            profile = getattr(request.user, "student_profile", None)
            if profile and profile.target_role:
                target_role = profile.target_role
            else:
                target_role = "General Student"

        # Use cached resume text or extract if not found
        resume_text = resume.extracted_text
        if not resume_text:
            try:
                resume_text = agent.parse_resume(resume.file.path)
            except Exception:
                try:
                    resume.file.open("rb")
                    resume_text = agent.parse_resume(resume.file)
                except Exception as ex:
                    return Response({"detail": f"Failed to parse resume document: {ex}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

            if not resume_text:
                return Response({"detail": "Extracted text is empty. Make sure the document is readable and not scanned image."}, status=status.HTTP_422_UNPROCESSABLE_ENTITY)
            
            resume.extracted_text = resume_text
            resume.save()

        # Run Resume Agent evaluation
        analysis_data = agent.analyze_resume(resume_text, target_role)

        # Save or update ResumeAnalysis
        analysis, created = ResumeAnalysis.objects.update_or_create(
            resume=resume,
            defaults={
                "ats_score": analysis_data.get("ats_score", 0),
                "resume_score": analysis_data.get("resume_score", 0),
                "detected_skills": analysis_data.get("detected_skills", []),
                "strengths": analysis_data.get("strengths", []),
                "weaknesses": analysis_data.get("weaknesses", []),
                "recommendations": analysis_data.get("recommendations", []),
            }
        )

        # Save or update SkillGap
        SkillGap.objects.update_or_create(
            analysis=analysis,
            defaults={
                "missing_skills": analysis_data.get("missing_skills", []),
                "recommended_skills": analysis_data.get("recommended_skills", []),
            }
        )

        serializer = ResumeAnalysisSerializer(analysis)
        return Response(serializer.data, status=status.HTTP_200_OK)
    except Exception as e:
        if "violates foreign key constraint" in str(e).lower() or "resume_id" in str(e).lower():
            return Response(
                {"detail": "This resume has been replaced by a newer upload. Please run the analysis again."},
                status=status.HTTP_409_CONFLICT
            )
        logger.error(f"Error during resume analysis view: {e}", exc_info=True)
        return Response({"detail": f"Server error during analysis: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def jd_match(request):
    """
    POST /api/resume/jd-match/
    Matches the user's latest resume against a provided job description.
    Updates the jd_match_score in the database.
    """
    job_description = (request.data.get("job_description") or "").strip()
    if not job_description:
        return Response({"detail": "job_description is required in the body."}, status=status.HTTP_400_BAD_REQUEST)
    if len(job_description.split()) < 8:
        return Response(
            {"detail": "That job description looks too short to extract real requirements from. Paste the full job posting (responsibilities/requirements), not just a job title."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        resume = Resume.objects.filter(user=request.user).latest("uploaded_at")
    except Resume.DoesNotExist:
        return Response({"detail": "Please upload a resume first."}, status=status.HTTP_422_UNPROCESSABLE_ENTITY)

    # Get latest analysis or return error (must analyze first)
    try:
        analysis = resume.analysis
    except ResumeAnalysis.DoesNotExist:
        return Response({"detail": "Please run general analysis first using the /api/resume/analyze/ endpoint."}, status=status.HTTP_400_BAD_REQUEST)

    # Use cached resume text or extract if not found
    resume_text = resume.extracted_text
    if not resume_text:
        try:
            resume_text = agent.parse_resume(resume.file.path)
        except Exception:
            try:
                resume.file.open("rb")
                resume_text = agent.parse_resume(resume.file)
            except Exception as ex:
                return Response({"detail": f"Failed to parse resume document: {ex}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        
        resume.extracted_text = resume_text
        resume.save()

    # Match JD
    match_data = agent.compare_with_jd(resume_text, job_description, detected_skills=analysis.detected_skills)

    # Update jd_match_score on the analysis model
    analysis.jd_match_score = match_data.get("jd_match_score", 0)
    analysis.save()

    # Index job description in RAG database separately
    try:
        retriever = RAGRetriever()
        title = f"JD_{request.user.username}_{analysis.id}"
        retriever.index_text(title=title, text=job_description, source_type="jd")
    except Exception as e:
        pass

    return Response(match_data, status=status.HTTP_200_OK)

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_analytics(request):
    """
    GET /api/resume/analytics/
    Retrieves the latest analysis and a history of previous score trends for the student.
    """
    resumes = Resume.objects.filter(user=request.user).order_by("-uploaded_at")
    if not resumes.exists():
        return Response({"detail": "No resumes uploaded for this user."}, status=status.HTTP_404_NOT_FOUND)

    latest_resume = resumes.first()
    
    # 1. Fetch latest analysis details
    latest_data = None
    try:
        latest_analysis = latest_resume.analysis
        latest_serializer = ResumeAnalysisSerializer(latest_analysis)
        latest_data = latest_serializer.data
    except ResumeAnalysis.DoesNotExist:
        pass

    # 2. Compile scoring history trends over time
    history = []
    analyses = ResumeAnalysis.objects.filter(resume__user=request.user).order_by("created_at")
    for item in analyses:
        serializer = ResumeAnalysisSerializer(item)
        data = serializer.data
        data["date"] = item.created_at.strftime("%Y-%m-%d")
        history.append(data)

    return Response({
        "latest_analysis": latest_data,
        "history": history
    }, status=status.HTTP_200_OK)
