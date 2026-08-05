import os
import json
import datetime
import logging
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import CommunicationAssessment, SpeakingSession, LanguageProgress, CommunicationDailyActivity
from .serializers import (
    CommunicationAssessmentSerializer,
    SpeakingSessionSerializer,
    LanguageProgressSerializer
)
from .services.communication_agent import CommunicationAgent
from core.groq_client import get_groq_client, generate_completion, get_model_for_task

logger = logging.getLogger(__name__)

# Instantiate the service agent
agent = CommunicationAgent()

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def analyze_speaking(request):
    """
    POST /api/communication/speaking/
    Accepts an audio file upload, transcribes it, runs evaluation, and saves progress.
    """
    if "audio_file" not in request.FILES:
        return Response(
            {"detail": "No audio file uploaded. Use 'audio_file' as the parameter key."},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    audio_file = request.FILES["audio_file"]
    if audio_file.size == 0:
        return Response(
            {"detail": "Uploaded audio file is empty (0 bytes)."},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Simple check on extensions
    name = audio_file.name.lower()
    if not (name.endswith(".wav") or name.endswith(".mp3") or name.endswith(".m4a") or name.endswith(".webm") or name.endswith(".ogg") or name.endswith(".bin")):
        return Response(
            {"detail": "Unsupported audio format. Please upload WAV, MP3, M4A, WEBM, or OGG."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        result = agent.analyze_speaking(request.user, audio_file)
        return Response(result, status=status.HTTP_201_CREATED)
    except Exception as e:
        return Response(
            {"detail": f"Error analyzing speaking audio: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def analyze_communication(request):
    """
    POST /api/communication/analyze/
    Evaluates text communication (email, interview response, corporate writing).
    """
    text = request.data.get("text")
    context = request.data.get("context", "general")
    
    if not text:
        return Response(
            {"detail": "Parameter 'text' is required in request body."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        assessment = agent.evaluate_communication(
            user=request.user,
            text=text,
            context=context,
            assessment_type="writing"
        )
        
        # Optionally compile friendly narrative feedback
        narrative_feedback = agent.generate_feedback({
            "grammar_score": assessment.grammar_score,
            "fluency_score": assessment.fluency_score,
            "confidence_score": assessment.confidence_score,
            "vocabulary_score": assessment.vocabulary_score,
            "overall_score": assessment.overall_score,
            "strengths": assessment.strengths,
            "weaknesses": assessment.weaknesses,
            "recommendations": assessment.recommendations
        })

        serializer = CommunicationAssessmentSerializer(assessment)
        data = serializer.data
        data["feedback_narrative"] = narrative_feedback

        return Response(data, status=status.HTTP_200_OK)
    except Exception as e:
        return Response(
            {"detail": f"Error evaluating communication text: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def language_practice(request):
    """
    POST /api/communication/language-practice/
    Coordinates language tasks generation or chat conversational partner response.
    """
    action = request.data.get("action", "generate_tasks")
    language = request.data.get("language")
    level = request.data.get("level", "Beginner")
    
    if not language:
        return Response(
            {"detail": "Parameter 'language' is required."},
            status=status.HTTP_400_BAD_REQUEST
        )

    # 1. Action: Generate Exercises
    if action == "generate_tasks":
        try:
            tasks = agent.generate_practice_tasks(language, level)
            return Response({"tasks": tasks}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response(
                {"detail": f"Error generating tasks: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
            
    # 2. Action: Chat Partner
    elif action == "chat":
        message = request.data.get("message")
        chat_history = request.data.get("chat_history", [])
        scenario = request.data.get("scenario", "General Conversation")
        
        if not message:
            return Response(
                {"detail": "Parameter 'message' is required for chat action."},
                status=status.HTTP_400_BAD_REQUEST
            )
            
        try:
            reply = agent.chat_practice(language, level, message, chat_history, scenario=scenario)
            
            # Increment lessons completed and update score in LanguageProgress
            progress, created = LanguageProgress.objects.get_or_create(
                user=request.user,
                language=language,
                level=level,
                defaults={"score": 70.0, "lessons_completed": 0}
            )
            progress.lessons_completed += 1
            # Simple grading: if AI has corrections, reduce score slightly, otherwise improve it
            corrections = reply.get("corrections", [])
            if corrections:
                progress.score = max(50.0, progress.score - 1.5)
            else:
                progress.score = min(100.0, progress.score + 1.0)
            progress.save()

            reply["language_progress"] = LanguageProgressSerializer(progress).data
            return Response(reply, status=status.HTTP_200_OK)
        except Exception as e:
            return Response(
                {"detail": f"Error in chat practice partner session: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    else:
        return Response(
            {"detail": f"Unsupported action '{action}'. Use 'generate_tasks' or 'chat'."},
            status=status.HTTP_400_BAD_REQUEST
        )

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_analytics(request):
    """
    GET /api/communication/analytics/
    Retrieves score trends, latest assessments, speaking history, and language progress.
    """
    try:
        user = request.user
        
        # 1. Fetch latest assessment details
        latest_assessment = CommunicationAssessment.objects.filter(user=user).order_by("-assessment_date").first()
        latest_data = None
        if latest_assessment:
            latest_data = CommunicationAssessmentSerializer(latest_assessment).data
            latest_data["feedback_narrative"] = agent.generate_feedback(latest_data)

        # 2. Compile assessment scoring history
        history = []
        assessments = CommunicationAssessment.objects.filter(user=user).order_by("assessment_date")
        for item in assessments:
            history.append({
                "id": item.id,
                "date": item.assessment_date.strftime("%Y-%m-%d"),
                "grammar_score": item.grammar_score,
                "fluency_score": item.fluency_score,
                "confidence_score": item.confidence_score,
                "vocabulary_score": item.vocabulary_score,
                "overall_score": item.overall_score,
                "type": item.assessment_type
            })

        # 3. Speaking sessions history
        sessions = SpeakingSession.objects.filter(user=user).order_by("-created_at")
        sessions_data = SpeakingSessionSerializer(sessions, many=True).data

        # 4. Language progress records
        progress = LanguageProgress.objects.filter(user=user).order_by("language")
        progress_data = LanguageProgressSerializer(progress, many=True).data

        return Response({
            "latest_assessment": latest_data,
            "history": history,
            "speaking_sessions": sessions_data,
            "language_progress": progress_data
        }, status=status.HTTP_200_OK)
    except Exception as e:
        return Response(
            {"detail": f"Error fetching analytics data: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


# ── DAILY CHALLENGES DATA ───────────────────────────────────────────────────
DAILY_CHALLENGES = [
    {
        "id": 1,
        "day_number": "Day 64",
        "title": "Believe in Yourself",
        "text": "Believe in yourself and all that you are. Know that there is something inside you that is greater than any obstacle. Every day is a new beginning, a chance to write a new story. Do not let yesterday's failures define tomorrow's successes. Stand tall, speak clearly, and trust your journey. You are capable of amazing things.",
        "difficulty": "Medium",
        "tips": "Focus on speaking slowly and breathing at punctuation marks. Pronounce the 'th' in 'there' and 'things' clearly.",
    },
    {
        "id": 2,
        "day_number": "Day 1",
        "title": "Speak with Confidence",
        "text": "Confidence is not 'they will like me'. Confidence is 'I will be fine if they don't'. Speak with conviction, let your voice carry your value, and don't shrink back from being heard. You have a message worth sharing.",
        "difficulty": "Easy",
        "tips": "Project your voice slightly louder than usual. Emphasize the word 'conviction' and 'value'.",
    },
    {
        "id": 3,
        "day_number": "Day 2",
        "title": "The Power of Pausing",
        "text": "The right word may be effective, but no word was ever as effective as a rightly-timed pause. Silence is not empty; it is deep and full of expectation. Control your tempo. Rushing is the enemy of clarity.",
        "difficulty": "Medium",
        "tips": "Add a literal 1-second pause after 'pause' and 'expectation'. Speed up slightly on 'rushing' and slow down on 'clarity'.",
    },
    {
        "id": 4,
        "day_number": "Day 3",
        "title": "Overcoming Fear",
        "text": "Fear is a reaction, but courage is a decision. When you step onto the stage of communication, look at your listeners not as critics, but as friends waiting to hear your message. Connect, don't just speak.",
        "difficulty": "Medium",
        "tips": "Keep your tone warm and friendly. Pronounce the 'g' in 'stage' cleanly.",
    },
    {
        "id": 5,
        "day_number": "Day 4",
        "title": "Clear Articulation",
        "text": "Speak clearly, speak cleanly, speak with purpose. Let every syllable breathe. Good communication is not about using complex words, but about making simple words resonate deeply. Keep it simple and clear.",
        "difficulty": "Hard",
        "tips": "Articulate the word 'syllable' and 'resonate' clearly. Ensure the consonants 't' and 'p' are crisp.",
    },
    {
        "id": 6,
        "day_number": "Day 5",
        "title": "Active Listening",
        "text": "Most people do not listen with the intent to understand; they listen with the intent to reply. True connection begins when we quiet our own minds and truly receive the other person's words.",
        "difficulty": "Easy",
        "tips": "Emphasize 'understand' and 'reply'. Keep a steady, calm, reflective tone.",
    },
    {
        "id": 7,
        "day_number": "Day 6",
        "title": "The Rhythm of Speech",
        "text": "Language has a melody, a rise and fall that makes it alive. Vary your pitch, emphasize key ideas, and let your voice paint a picture that captivates the listener. Let your speech flow naturally.",
        "difficulty": "Hard",
        "tips": "Vary your pitch up on 'melody' and down on 'alive'. Speak 'paint a picture' with a descriptive tone.",
    }
]

import zoneinfo
from django.utils import timezone

def get_user_local_date(request):
    user_tz_str = request.META.get('HTTP_X_USER_TIMEZONE', 'UTC')
    try:
        user_tz = zoneinfo.ZoneInfo(user_tz_str)
    except Exception:
        user_tz = zoneinfo.ZoneInfo('UTC')
    return timezone.now().astimezone(user_tz).date()

def get_daily_challenge_for_date(date_obj, user=None):
    from apps.admin.models import DailyChallenge
    
    # Try fetching from DB first
    db_challenge = DailyChallenge.objects.filter(challenge_date=date_obj, is_active=True).first()
    if db_challenge:
        return {
            "id": db_challenge.id,
            "day_number": f"Day {date_obj.toordinal() - 739000}",
            "title": db_challenge.title,
            "text": db_challenge.description,
            "difficulty": "Medium",
            "tips": "Focus on speaking slowly and clearly, paying attention to punctuation."
        }
        
    # If no challenge exists for today, generate one dynamically using LLM and save it!
    target_role = "Software Developer"
    if user:
        try:
            profile = user.student_profile
            if profile and profile.target_role:
                target_role = profile.target_role
        except Exception:
            pass

    system_prompt = (
        "You are an expert communication coach. Your job is to generate a new, unique daily reading fluency passage "
        "and speaking challenge topic for a career-readiness platform.\n"
        f"The user's target career role is: {target_role}.\n\n"
        "Generate a professional, inspiring, and career-oriented reading passage (3-4 sentences, about 50-60 words) "
        "that helps the student practice clarity, pacing, and professional vocabulary.\n\n"
        "You must output a valid JSON object matching the following structure:\n"
        "{\n"
        "  \"title\": \"<short catchy title>\",\n"
        "  \"text\": \"<the reading passage text>\",\n"
        "  \"difficulty\": \"<Easy, Medium, or Hard>\",\n"
        "  \"tips\": \"<1 sentence pronunciation or pacing tip>\"\n"
        "}\n"
        "Respond strictly with valid JSON."
    )
    
    prompt = f"Date: {date_obj.strftime('%Y-%m-%d')}\nGenerate the challenge now."
    response = generate_completion(
        prompt=prompt,
        system_prompt=system_prompt,
        response_format={"type": "json_object"},
        model=get_model_for_task("chat_quality")
    )
    
    challenge_data = None
    if response:
        try:
            challenge_data = json.loads(response)
        except Exception:
            pass
            
    if challenge_data:
        # Save to DB so it persists for this date
        try:
            new_challenge = DailyChallenge.objects.create(
                title=challenge_data.get("title", "Daily Reading Challenge"),
                description=challenge_data.get("text", ""),
                challenge_date=date_obj,
                is_active=True
            )
            return {
                "id": new_challenge.id,
                "day_number": f"Day {date_obj.toordinal() - 739000}",
                "title": new_challenge.title,
                "text": new_challenge.description,
                "difficulty": challenge_data.get("difficulty", "Medium"),
                "tips": challenge_data.get("tips", "Focus on clear pronunciation.")
            }
        except Exception as e:
            logger.error(f"Error saving auto-generated DailyChallenge: {e}")
            
    # Fallback to static
    days_since_epoch = date_obj.toordinal()
    idx = days_since_epoch % len(DAILY_CHALLENGES)
    challenge = DAILY_CHALLENGES[idx].copy()
    challenge["id"] = days_since_epoch
    challenge["day_number"] = f"Day {days_since_epoch - 739000}"
    return challenge

def calculate_streak(user, today):
    activities = set(
        CommunicationDailyActivity.objects.filter(
            user=user,
            has_visited=True
        ).values_list("date", flat=True)
    )
    
    if not activities:
        return 0
        
    streak = 0
    current_date = today
    
    if current_date not in activities:
        current_date = today - datetime.timedelta(days=1)
        if current_date not in activities:
            return 0
            
    while current_date in activities:
        streak += 1
        current_date -= datetime.timedelta(days=1)
        
    return streak


# ── DAILY CHALLENGE & VISITS API VIEWS ──────────────────────────────────────

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def log_visit(request):
    """
    POST /api/communication/visit/
    Logs user visit for today. Returns activity history.
    """
    try:
        user = request.user
        today = get_user_local_date(request)
        
        activity, created = CommunicationDailyActivity.objects.get_or_create(
            user=user,
            date=today,
            defaults={"has_visited": True, "has_completed_challenge": False}
        )
        if not created and not activity.has_visited:
            activity.has_visited = True
            activity.save()
            
        start_date = today - datetime.timedelta(days=90)
        activities = CommunicationDailyActivity.objects.filter(
            user=user,
            date__gte=start_date
        ).order_by("date")
        
        history = []
        for act in activities:
            history.append({
                "date": act.date.strftime("%Y-%m-%d"),
                "has_visited": act.has_visited,
                "has_completed_challenge": act.has_completed_challenge
            })
            
        streak = calculate_streak(user, today)
        
        # Save streak in StudentProfile so it reflects globally
        try:
            profile = user.student_profile
            profile.streak = streak
            profile.save()
        except Exception:
            pass
            
        return Response({
            "success": True,
            "today": today.strftime("%Y-%m-%d"),
            "streak": streak,
            "activity_history": history
        }, status=status.HTTP_200_OK)
    except Exception as e:
        return Response(
            {"detail": f"Error logging visit: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_daily_challenge(request):
    """
    GET /api/communication/daily-challenge/
    Returns the daily challenge for today.
    """
    try:
        user = request.user
        today = get_user_local_date(request)
        challenge = get_daily_challenge_for_date(today, user=request.user)
        
        activity = CommunicationDailyActivity.objects.filter(
            user=user,
            date=today
        ).first()
        
        completed = activity.has_completed_challenge if activity else False
        
        # Get real XP and streak
        xp_val = 0
        streak_val = 0
        try:
            profile = user.student_profile
            xp_val = profile.xp
            streak_val = profile.streak
        except StudentProfile.DoesNotExist:
            pass
            
        return Response({
            "challenge": challenge,
            "completed": completed,
            "xp": xp_val,
            "streak": streak_val
        }, status=status.HTTP_200_OK)
    except Exception as e:
        return Response(
            {"detail": f"Error fetching daily challenge: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def submit_daily_challenge(request):
    """
    POST /api/communication/daily-challenge/submit/
    Submits audio for today's daily challenge.
    Transcribes it, evaluates it against the challenge text,
    updates activity record, and returns feedback.
    """
    if "audio_file" not in request.FILES:
        return Response(
            {"detail": "No audio file uploaded."},
            status=status.HTTP_400_BAD_REQUEST
        )
        
    audio_file = request.FILES["audio_file"]
    if audio_file.size == 0:
        return Response(
            {"detail": "Uploaded audio file is empty (0 bytes)."},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    try:
        user = request.user
        today = get_user_local_date(request)
        challenge = get_daily_challenge_for_date(today, user=request.user)
        backup_text = request.data.get("backup_text") or request.POST.get("backup_text")
        
        transcript_text = ""
        client = get_groq_client()
        
        if client:
            try:
                audio_file.seek(0)
                file_name = audio_file.name or "speaking.wav"
                transcription = client.audio.transcriptions.create(
                    file=(file_name, audio_file.read(), audio_file.content_type),
                    model=get_model_for_task("speech_best")
                )
                transcript_text = transcription.text
            except Exception as e:
                logger.error(f"[CommunicationAgent] Speech-to-text failed: {e}")
                transcript_text = backup_text or agent._fallback_transcript(audio_file)
        else:
            logger.warning("[CommunicationAgent] Groq client not configured, using fallback transcript.")
            transcript_text = backup_text or agent._fallback_transcript(audio_file)
            
        is_silent = not transcript_text or len(transcript_text.strip().split()) < 3
        
        eval_data = None
        if is_silent:
            transcript_text = transcript_text or "(No speech detected)"
            eval_data = {
                "reading_accuracy": 0,
                "fluency_score": 0,
                "confidence_score": 0,
                "overall_score": 0,
                "feedback": "No speech detected. Please speak clearly into the microphone."
            }
        else:
            system_prompt = (
                "You are an expert speech and communication coach. "
                "Evaluate the user's spoken transcript against the target challenge text.\n"
                f"Target Text: \"{challenge['text']}\"\n\n"
                "Evaluate the following metrics:\n"
                "- reading_accuracy: integer (0 to 100) - how accurately the user read the target text (ignoring minor word slips, but penalizing skipped lines or completely wrong text)\n"
                "- fluency_score: integer (0 to 100) - how smooth and fluent the speech seems based on transcript structure\n"
                "- confidence_score: integer (0 to 100) - estimated confidence\n"
                "- overall_score: integer (0 to 100) - average of the above\n"
                "- feedback: string - a short encouraging review (2-3 sentences) detailing pronunciation suggestions and areas of success.\n\n"
                "Format the response strictly as valid JSON, with no other text, having keys: 'reading_accuracy', 'fluency_score', 'confidence_score', 'overall_score', 'feedback'."
            )
            
            prompt = f"User Transcript: {transcript_text}"
            
            try:
                response = generate_completion(
                    prompt=prompt,
                    system_prompt=system_prompt,
                    response_format={"type": "json_object"},
                    model=get_model_for_task("chat_quality")
                )
                if response:
                    eval_data = json.loads(response)
            except Exception as e:
                logger.error(f"[CommunicationAgent] Daily Challenge LLM Evaluation failed: {e}")
                
            if not eval_data:
                eval_data = {
                    "reading_accuracy": 80,
                    "fluency_score": 75,
                    "confidence_score": 75,
                    "overall_score": 77,
                    "feedback": "Good job! You read the text clearly. Focus on word endings and pacing."
                }
            
        session = SpeakingSession.objects.create(
            user=user,
            audio_file=audio_file,
            transcript=transcript_text,
            score=float(eval_data.get("overall_score", 70.0)),
            feedback=eval_data.get("feedback", "")
        )
        
        activity, created = CommunicationDailyActivity.objects.get_or_create(
            user=user,
            date=today,
            defaults={"has_visited": True, "has_completed_challenge": True}
        )
        # Save completion state
        already_completed = activity.has_completed_challenge
        if not already_completed:
            activity.has_completed_challenge = True
            activity.has_visited = True
            activity.save()
            
        streak = calculate_streak(user, today)
        
        # Save XP and streak in StudentProfile
        try:
            profile = user.student_profile
            overall_score = float(eval_data.get("overall_score", 70.0))
            if overall_score >= 90:
                xp_earned = 120
            elif overall_score >= 80:
                xp_earned = 100
            elif overall_score >= 70:
                xp_earned = 70
            elif overall_score>=60:
                xp_earned = 50
            elif overall_score>=50:
                xp_earned = 40
            else:
                xp_earned = 0
                
            if not already_completed:
                profile.xp += xp_earned
            profile.streak = streak
            profile.last_challenge_date = today
            profile.save()
        except StudentProfile.DoesNotExist:
            pass
        
        start_date = today - datetime.timedelta(days=90)
        activities = CommunicationDailyActivity.objects.filter(
            user=user,
            date__gte=start_date
        ).order_by("date")
        
        history = []
        for act in activities:
            history.append({
                "date": act.date.strftime("%Y-%m-%d"),
                "has_visited": act.has_visited,
                "has_completed_challenge": act.has_completed_challenge
            })
            
        return Response({
            "success": True,
            "session_id": session.id,
            "transcript": transcript_text,
            "evaluation": eval_data,
            "streak": streak,
            "xp_earned": xp_earned,
            "activity_history": history
        }, status=status.HTTP_201_CREATED)
        
    except Exception as e:
        return Response(
            {"detail": f"Error submitting daily challenge: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_activity_log(request):
    """
    GET /api/communication/activity/
    Returns user's daily activity history and streak.
    """
    try:
        user = request.user
        today = get_user_local_date(request)
        
        start_date = today - datetime.timedelta(days=90)
        activities = CommunicationDailyActivity.objects.filter(
            user=user,
            date__gte=start_date
        ).order_by("date")
        
        history = []
        for act in activities:
            history.append({
                "date": act.date.strftime("%Y-%m-%d"),
                "has_visited": act.has_visited,
                "has_completed_challenge": act.has_completed_challenge
            })
            
        streak = calculate_streak(user, today)
            
        return Response({
            "streak": streak,
            "activity_history": history
        }, status=status.HTTP_200_OK)
    except Exception as e:
        return Response(
            {"detail": f"Error fetching activity log: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_speaking_topic(request):
    """
    GET /api/communication/speaking/topic/
    Returns a dynamically generated daily speaking prompt topic based on date & target role.
    """
    try:
        user = request.user
        today = get_user_local_date(request)
        
        target_role = "Software Developer"
        try:
            profile = user.student_profile
            if profile and profile.target_role:
                target_role = profile.target_role
        except Exception:
            pass

        system_prompt = (
            "You are an expert technical interviewer and communication coach. "
            "Generate a single, compelling mock interview speaking prompt or question for a student.\n"
            f"Their target role is: {target_role}.\n\n"
            "The prompt must ask them to explain a specific concept, project scenario, behavioral situation, "
            "or technical trade-off related to their role. Keep the prompt/question concise (1-2 sentences) "
            "and highly engaging.\n\n"
            "Format the response strictly as valid JSON with keys: 'title' (e.g. 'Software Architecture Trade-offs') and 'prompt' (e.g. 'Explain the trade-offs of using microservices...')."
        )
        
        prompt = f"Date: {today.strftime('%Y-%m-%d')}\nGenerate the speaking topic now."
        response = generate_completion(
            prompt=prompt,
            system_prompt=system_prompt,
            response_format={"type": "json_object"},
            model=get_model_for_task("chat_quality")
        )
        
        topic_data = None
        if response:
            try:
                topic_data = json.loads(response)
            except Exception:
                pass
                
        if not topic_data:
            topic_data = {
                "title": "Explain your final year project",
                "prompt": "Describe the core problem, your tech stack, and the most challenging technical roadblock you resolved in your final project."
            }
            
        return Response(topic_data, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"detail": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

