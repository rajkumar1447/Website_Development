# Import Necessary Libraries.
import os
import json
import re
import random
from typing import Dict
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()


class WebsiteGenerator:
    def __init__(self):
        self.model = "llama-3.3-70b-versatile"

        api_key = os.getenv("GROQ_API_KEY")

        if not api_key:
            raise RuntimeError("GROQ_API_KEY not set in environment")

        self.client = OpenAI(
            api_key=api_key,
            base_url="https://api.groq.com/openai/v1"
        )

    # Function to extract the json
    def extract_json(self, text: str) -> str:
        match = re.search(r"\{.*\}", text, re.DOTALL)
        if not match:
            raise ValueError("No JSON found in AI response")
        return match.group(0)


    # Function to call the AI to generate.
    def call_ai(self, prompt: str) -> str:
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[
                {
                    "role": "system",
                    "content": "You generate ONLY strict JSON. No explanations. No markdown."
                },
                {"role": "user", "content": prompt}
            ],
            temperature=1.0  # More randomness
        )

        return response.choices[0].message.content.strip()


    # Function to validate the config file
    def validate_config(self, config: Dict) -> Dict:

        allowed_hero = ["centered", "left-image", "split-screen"]
        allowed_cards = ["classic", "overlay", "minimal"]
        allowed_navbar = ["transparent", "solid", "centered"]

        if config["layout"]["hero_style"] not in allowed_hero:
            config["layout"]["hero_style"] = random.choice(allowed_hero)

        if config["layout"]["product_card_style"] not in allowed_cards:
            config["layout"]["product_card_style"] = random.choice(allowed_cards)

        if config["layout"]["navbar_style"] not in allowed_navbar:
            config["layout"]["navbar_style"] = random.choice(allowed_navbar)

        config["layout"]["grid_columns"] = random.randint(2, 5)

        return config

    # Function to do the fallback if the AI not available.
    def random_fallback(self, website_title, subcategory):

        personalities = ["luxury", "minimal", "tech", "playful", "bold"]
        hero_styles = ["centered", "left-image", "split-screen"]
        card_styles = ["classic", "overlay", "minimal"]
        navbar_styles = ["transparent", "solid", "centered"]
        fonts = ["Inter", "Poppins", "Playfair Display", "Montserrat", "Orbitron"]

        return {
            "brand_personality": random.choice(personalities),
            "theme": {
                "primary_color": f"#{random.randint(0, 0xFFFFFF):06x}",
                "secondary_color": f"#{random.randint(0, 0xFFFFFF):06x}",
                "bg_color": "#ffffff",
                "text_color": "#111111",
                "font_family": random.choice(fonts),
                "border_radius": random.choice(["rounded-xl", "rounded-2xl", "rounded-none"]),
                "card_shadow": random.choice(["shadow-md", "shadow-lg", "shadow-sm"]),
                "button_style": ""
            },
            "layout": {
                "type": random.choice(["modern", "split", "cards", "sidebar"]),
                "navbar_style": random.choice(navbar_styles),
                "hero_style": random.choice(hero_styles),
                "product_card_style": random.choice(card_styles),
                "grid_columns": random.randint(2, 5)
            },
            "sections_order": [
                "hero",
                "featured_products",
                "footer"
            ],
            "content": {
                "hero_headline": f"Discover {website_title}",
                "hero_subheadline": f"Premium {subcategory} Collection",
                "cta_text": random.choice(["Shop Now", "Explore", "Buy Today"])
            }
        }


    # Function to generate the config file.
    def generate_website_config(self, website_title: str, category: str, subcategory: str) -> Dict:

        random_seed = os.urandom(4).hex()

        prompt = f"""
        Random Seed: {random_seed}

        Create a completely unique ecommerce website configuration.

        Website Name: {website_title}
        Category: {category}
        Subcategory: {subcategory}

        Requirements:
        - Make this design VERY different from common templates
        - Use bold or unusual color combinations
        - Use different Google Fonts
        - Randomize grid columns between 2 and 5
        - Choose different hero style, card style, navbar style

        IMPORTANT:
        - Generate a UNIQUE hero_image URL relevant to the category, subcategory, and brand personality


        Allowed values:
        hero_style: centered, left-image, split-screen
        product_card_style: classic, overlay, minimal
        navbar_style: transparent, solid, centered

        Return STRICT JSON only with this structure:

        {{
        "brand_personality": "",
        "theme": {{
            "primary_color": "",
            "secondary_color": "",
            "bg_color": "",
            "text_color": "",
            "font_family": "",
            "border_radius": "",
            "card_shadow": "",
            "button_style": ""
        }},
        "layout": {{
            "type": "",
            "navbar_style": "",
            "hero_style": "",
            "product_card_style": "",
            "grid_columns": 3
        }},
        "hero_image": "",
        "sections_order": [
            "hero",
            "featured_products",
            "footer"
        ],
        "content": {{
            "hero_headline": "",
            "hero_subheadline": "",
            "cta_text": ""
        }}
        }}
        """

        try:
            ai_raw = self.call_ai(prompt)
            print("AI RAW RESPONSE:\n", ai_raw)

            ai_json = self.extract_json(ai_raw)
            config = json.loads(ai_json)

            config = self.validate_config(config)

            return config

        except Exception as e:
            print("AI FAILED → Using structural random fallback:", e)
            return self.random_fallback(website_title, subcategory)


# Singleton
ai_generator = WebsiteGenerator()
