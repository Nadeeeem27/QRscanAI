import os
import base64
from io import BytesIO

from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.parsers import MultiPartParser, FormParser

import google.generativeai as genai
from gtts import gTTS

from .models import Product
from .serializers import ProductSerializer, ProductPublicSerializer
from billing.services import deduct_ai_usage, InsufficientBalanceError

# Configure Gemini
genai.configure(api_key=os.environ.get("GOOGLE_API_KEY"))


# ─── Public endpoints (no auth — used by scanned QR pages) ─────────────────

class ProductDetailPublicView(generics.RetrieveAPIView):
    """Public: fetch product by QR code identifier."""
    queryset = Product.objects.all()
    serializer_class = ProductPublicSerializer
    lookup_field = 'qr_code'
    permission_classes = [AllowAny]


class ChatView(APIView):
    """Public: text chat about a product."""
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        product_id = request.data.get('product_id')
        question = request.data.get('question')

        if not product_id or not question:
            return Response({"error": "Missing product_id or question"}, status=status.HTTP_400_BAD_REQUEST)

        product = get_object_or_404(Product, id=product_id)
        language = request.data.get('language') or request.query_params.get('language', 'en')
        
        language_map = {
            'ml': 'Malayalam',
            'en': 'English',
            'ar': 'Arabic (Gulf/Middle Eastern dialect)'
        }
        target_language = language_map.get(language, 'English')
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
            
            # Extract usage metadata for billing
            usage = getattr(response, 'usage_metadata', None)
            input_tokens = getattr(usage, 'prompt_token_count', 0) if usage else 0
            output_tokens = getattr(usage, 'candidates_token_count', 0) if usage else 0

            # Deduct from product owner's wallet
            if product.owner:
                try:
                    deduct_ai_usage(product.owner, input_tokens, output_tokens, request_type='text_chat')
                except InsufficientBalanceError:
                    # TESTING: Skip payment check - remove this for production
                    pass
                    # return Response({
                    #     "answer": "ക്ഷമിക്കണം, ഈ സേവനം താൽക്കാലികമായി ലഭ്യമല്ല. (Insufficient balance)" if language == 'ml' else "I'm sorry, this service is temporarily unavailable. (Insufficient balance)"
                    # }, status=status.HTTP_402_PAYMENT_REQUIRED)

            if response.candidates and response.candidates[0].content.parts:
                ai_answer = response.text
            else:
                ai_answer = "ക്ഷമിക്കണം, എനിക്ക് ഇതിന് മറുപടി നൽകാൻ കഴിയുന്നില്ല." if language == 'ml' else "I'm sorry, I can't respond to that."
            return Response({"answer": ai_answer})
        except Exception as e:
            print(f"CHAT ERROR: {str(e)}")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class VoiceChatView(APIView):
    """Public: voice chat about a product."""
    permission_classes = [AllowAny]
    parser_classes = (MultiPartParser, FormParser)

    def post(self, request, *args, **kwargs):
        product_id = request.data.get('product_id')
        audio_file = request.FILES.get('audio')

        if not product_id or not audio_file:
            return Response({"error": "Missing product_id or audio file"}, status=status.HTTP_400_BAD_REQUEST)

        product = get_object_or_404(Product, id=product_id)

        try:
            audio_bytes = audio_file.read()
            model = genai.GenerativeModel('gemini-flash-latest')
            audio_part = {"mime_type": "audio/webm", "data": audio_bytes}
            language = request.data.get('language') or request.query_params.get('language', 'en')
            
            language_map = {
                'ml': 'Malayalam',
                'en': 'English',
                'ar': 'Arabic (Gulf/Middle Eastern dialect)'
            }
            target_language = language_map.get(language, 'English')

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
            
            # Extract usage metadata for billing
            usage = getattr(response, 'usage_metadata', None)
            input_tokens = getattr(usage, 'prompt_token_count', 0) if usage else 0
            output_tokens = getattr(usage, 'candidates_token_count', 0) if usage else 0

            # Deduct from product owner's wallet
            if product.owner:
                try:
                    deduct_ai_usage(product.owner, input_tokens, output_tokens, request_type='voice_chat')
                except InsufficientBalanceError:
                    # TESTING: Skip payment check - remove this for production
                    pass
                    # return Response({
                    #     "error": "Insufficient balance"
                    # }, status=status.HTTP_402_PAYMENT_REQUIRED)

            full_text = response.text.strip()

            if "|||" in full_text:
                user_question, ai_answer = full_text.split("|||", 1)
                user_question = user_question.strip()
                ai_answer = ai_answer.strip()
            else:
                default_questions = {
                    'ml': "വരികൾ വ്യക്തമല്ല",
                    'en': "Listening...",
                    'ar': "جاري الاستماع..."
                }
                user_question = default_questions.get(language, "Listening...")
                ai_answer = full_text

            tts = gTTS(text=ai_answer, lang=language, slow=False)
            audio_fp = BytesIO()
            tts.write_to_fp(audio_fp)
            audio_fp.seek(0)
            audio_base64 = base64.b64encode(audio_fp.read()).decode('utf-8')

            return Response({"question": user_question, "answer": ai_answer, "audio_base64": audio_base64})

        except Exception as e:
            print(f"VOICE ERROR: {str(e)}")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# ─── Dashboard endpoints (JWT required — tenant-isolated) ───────────────────

class ProductListCreateView(generics.ListCreateAPIView):
    """Dashboard: list & create products for the logged-in user."""
    permission_classes = [IsAuthenticated]
    serializer_class = ProductSerializer

    def get_queryset(self):
        return Product.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class ProductRetrieveUpdateDestroyView(generics.RetrieveUpdateDestroyAPIView):
    """Dashboard: get, update, or delete a single product (owner only)."""
    permission_classes = [IsAuthenticated]
    serializer_class = ProductSerializer

    def get_queryset(self):
        return Product.objects.filter(owner=self.request.user)


class ProductRegenerateQRView(APIView):
    """Dashboard: force-regenerate the QR image for a product."""
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        product = get_object_or_404(Product, pk=pk, owner=request.user)
        # Clear existing QR image so save() regenerates it
        if product.qr_image:
            product.qr_image.delete(save=False)
            product.qr_image = None
        product.save()
        serializer = ProductSerializer(product, context={'request': request})
        return Response(serializer.data)
