import os
import google.generativeai as genai
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404
from products.models import Product
from billing.services import deduct_ai_usage, InsufficientBalanceError
from .models import AIUsageLog

# Configure Gemini
genai.configure(api_key=os.environ.get("GOOGLE_API_KEY"))

class AIDescriptionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        product_id = request.data.get('product_id')
        name = request.data.get('name')
        specs = request.data.get('specs')
        
        # If product_id is provided, pull from DB, else use provided name/specs
        if product_id:
            product = get_object_or_404(Product, id=product_id, owner=request.user)
            context_name = product.name
            context_specs = product.specs
        else:
            context_name = name
            context_specs = specs

        if not context_name:
            return Response({"error": "Product name is required"}, status=status.HTTP_400_BAD_REQUEST)

        prompt = f"""Generate a high-quality, professional, and SEO-optimized product description for a retail store.
Product Name: {context_name}
Specifications: {context_specs}

The description should be engaging, highlighting the key features and benefits. 
Keep it concise but detailed enough for a premium product listing. 
Include a 'Key Highlights' bullet point section at the end.
"""

        try:
            model = genai.GenerativeModel('gemini-flash-latest')
            response = model.generate_content(prompt)
            
            # Usage metadata
            usage = getattr(response, 'usage_metadata', None)
            input_tokens = getattr(usage, 'prompt_token_count', 0) if usage else 0
            output_tokens = getattr(usage, 'candidates_token_count', 0) if usage else 0

            # Deduct from wallet
            try:
                charge = deduct_ai_usage(request.user, input_tokens, output_tokens, request_type='description_gen')
            except InsufficientBalanceError:
                return Response({
                    "error": "Insufficient wallet balance to generate AI description."
                }, status=status.HTTP_402_PAYMENT_REQUIRED)

            # Log usage
            AIUsageLog.objects.create(
                user=request.user,
                request_type='description_gen',
                input_tokens=input_tokens,
                output_tokens=output_tokens,
                platform_charge=charge
            )

            if response.candidates and response.candidates[0].content.parts:
                ai_description = response.text
                return Response({"description": ai_description, "charge": charge})
            else:
                return Response({"error": "AI could not generate a description."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
