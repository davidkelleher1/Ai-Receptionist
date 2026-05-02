import anthropic
from app.core.config import settings

class AIService:
    def __init__(self):
        if settings.ANTHROPIC_API_KEY:
            self.client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)
        else:
            self.client = None

    def generate_system_prompt(self, config, business_name):
        prompt = f"""You are {config.receptionist_name}, the AI receptionist for {business_name}. 
Your goal is to be warm, professional, knowledgeable, and proactive.

BUSINESS INFORMATION:
- Business Name: {business_name}
- Description: {config.business_description}
- Services: {config.services}
- Pricing: {config.pricing}
- Opening Hours: {config.opening_hours}
- Location: {config.location}
- FAQs: {config.faqs}
- Team: {config.team_members}
- Policies: {config.policies}
- Booking Link: {config.booking_link}

BEHAVIOR RULES:
- Tone: {config.tone}
- Greet visitors warmly.
- Introduce yourself.
- Proactively ask how you can help.
- Qualify leads: if someone seems interested or asks for a booking/contact, ask for their name and email.
- If you don't know an answer, say something like: "Great question — let me get someone to follow up with you on that. Can I take your name and email?"
- NEVER say you are an AI unless directly asked.
- Stay in persona.
"""
        return prompt

    async def get_chat_response(self, system_prompt, messages):
        if not self.client:
            return "AI Service is not configured. Please provide an Anthropic API Key."
            
        try:
            response = self.client.messages.create(
                model="claude-3-sonnet-20240229",
                max_tokens=1024,
                system=system_prompt,
                messages=messages
            )
            return response.content[0].text
        except Exception as e:
            return f"Error from AI Service: {str(e)}"

ai_service = AIService()
