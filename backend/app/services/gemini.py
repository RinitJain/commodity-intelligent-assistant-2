from __future__ import annotations

import json
import logging

import httpx

from app.config import settings


logger = logging.getLogger(__name__)


class GeminiClient:
    endpoint = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"

    async def generate_json(self, prompt: str, schema_hint: dict) -> tuple[dict | None, bool]:
        if not settings.gemini_api_key:
            logger.info("Gemini skipped because no API key is configured.")
            return None, False

        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "responseMimeType": "application/json",
                "temperature": 0.2,
            },
        }

        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(
                    self.endpoint.format(model=settings.gemini_model),
                    params={"key": settings.gemini_api_key},
                    json=payload,
                )
                response.raise_for_status()
                body = response.json()
        except httpx.HTTPStatusError as exc:
            logger.warning(
                "Gemini HTTP error: status=%s model=%s. Falling back to deterministic logic.",
                exc.response.status_code,
                settings.gemini_model,
            )
            return None, False
        except httpx.HTTPError as exc:
            logger.warning(
                "Gemini transport error for model %s: %s. Falling back to deterministic logic.",
                settings.gemini_model,
                exc,
            )
            return None, False

        parts = body.get("candidates", [{}])[0].get("content", {}).get("parts", [])
        if not parts:
            logger.warning("Gemini returned no content parts. Falling back to deterministic logic.")
            return None, False

        raw_text = parts[0].get("text", "").strip()
        try:
            parsed = json.loads(raw_text)
        except json.JSONDecodeError:
            logger.warning("Gemini returned invalid JSON. Falling back to deterministic logic.")
            return None, False

        if isinstance(parsed, dict):
            logger.info("Gemini stage completed successfully.")
            return parsed, True

        return {"result": parsed, "schema_hint": schema_hint}, True


gemini_client = GeminiClient()
