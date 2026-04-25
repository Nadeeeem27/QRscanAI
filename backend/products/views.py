import os
import base64
import tempfile
from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from django.shortcuts import get_object_or_404
from django.core.files.storage import default_storage
from django.core.files.base import ContentFile
from .models import Product
from .serializers import ProductSerializer
import google.generativeai as genai
from gtts import gTTS
from io import BytesIO
import time

# Configure Gemini
genai.configure(api_key=os.environ.get("GOOGLE_API_KEY"))

class ProductDetailView(generics.RetrieveAPIView):
    queryset = Product.objects.all()
    serializer_class = ProductSerializer
    lookup_field = 'qr_code'

class ChatView(APIView):
    def post(self, request, *args, **kwargs):
        product_id = request.data.get('product_id')
        question = request.data.get('question')

        if not product_id or not question:
            return Response({"error": "Missing product_id or question"}, status=status.HTTP_400_BAD_REQUEST)

        product = get_object_or_404(Product, id=product_id)
        
        language = request.data.get('language') or request.query_params.get('language', 'ml')
        
        target_language = "Malayalam" if language == 'ml' else "English"
        language_instruction = f"You MUST speak ONLY in {target_language}. Answer in {target_language} script."
        
        prompt = f"""You are a helpful retail assistant.
Product Details:
Name: {product.name}
Specs: {product.specs}
Description: {product.description}

User Question:
{question}

Answer clearly, briefly, and accurately based only on the product details. {language_instruction}"""

        try:
            model = genai.GenerativeModel('gemini-flash-latest')
            response = model.generate_content(prompt)
            
            if response.candidates and response.candidates[0].content.parts:
                ai_answer = response.text
            else:
                ai_answer = "ക്ഷമിക്കണം, എനിക്ക് ഇതിന് മറുപടി നൽകാൻ കഴിയുന്നില്ല." if language == 'ml' else "I'm sorry, I can't respond to that."
            
            return Response({"answer": ai_answer})
        except Exception as e:
            print(f"CHAT ERROR: {str(e)}") # This will show the error in your terminal
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class VoiceChatView(APIView):
    parser_classes = (MultiPartParser, FormParser)

    def post(self, request, *args, **kwargs):
        product_id = request.data.get('product_id')
        audio_file = request.FILES.get('audio')

        if not product_id or not audio_file:
            return Response({"error": "Missing product_id or audio file"}, status=status.HTTP_400_BAD_REQUEST)

        product = get_object_or_404(Product, id=product_id)

        try:
            # Get audio bytes
            audio_bytes = audio_file.read()
            
            model = genai.GenerativeModel('gemini-flash-latest')
            
            # Merged Prompt: Transcribe + Answer in one trip to reduce latency
            audio_part = {
                "mime_type": audio_file.content_type,
                "data": audio_bytes
            }
            
            language = request.data.get('language') or request.query_params.get('language', 'ml')
            target_language = "Malayalam" if language == 'ml' else "English"
            
            system_context = f"""Product Details:
Name: {product.name}
Specs: {product.specs}
Description: {product.description}

MISSION:
1. Transcribe the user's voice message in {target_language} script.
2. Provide a helpful, accurate, and BRIEF answer based on the product details above.
3. Always reply strictly in {target_language} script.

OUTPUT FORMAT:
Provide the transcription and the answer separated by a unique delimiter '|||' like this:
Transcription goes here ||| Answer goes here"""

            response = model.generate_content([audio_part, system_context])
            
            # Split the merged response
            full_text = response.text.strip()
            if "|||" in full_text:
                user_question, ai_answer = full_text.split("|||", 1)
                user_question = user_question.strip()
                ai_answer = ai_answer.strip()
            else:
                user_question = "വരികൾ വ്യക്തമല്ല" if language == 'ml' else "Listening..."
                ai_answer = full_text

            # 2. Text to Speech (Using gTTS)
            tts = gTTS(text=ai_answer, lang=language)
            audio_fp = BytesIO()
            tts.write_to_fp(audio_fp)
            audio_fp.seek(0)
            
            audio_base64 = base64.b64encode(audio_fp.read()).decode('utf-8')

            return Response({
                "question": user_question,
                "answer": ai_answer,
                "audio_base64": audio_base64
            })
            
        except Exception as e:
            print(f"VOICE ERROR: {str(e)}")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

