"""
OpenAI LLM client wrapper.

Handles API calls, retries, error handling, and cost tracking.
"""

import json
import os
import sys
import time
import logging
from typing import Dict, Any, Optional
from dotenv import load_dotenv
import openai

# Load environment variables
load_dotenv()

logger = logging.getLogger(__name__)


def _flush_logs() -> None:
    """Flush stdout/stderr and logging streams so logs appear immediately in terminal."""
    try:
        sys.stderr.flush()
        sys.stdout.flush()
    except Exception:
        pass
    for h in logger.handlers:
        if getattr(h, "stream", None) is not None:
            try:
                h.stream.flush()
            except Exception:
                pass


def _extract_responses_api_content(response: Any) -> str:
    """
    Extract text content from OpenAI Responses API response.
    Handles SDK convenience property, output array, and dict-like structures.
    """
    # 1. SDK convenience property (Python SDK may expose output_text)
    if hasattr(response, "output_text") and response.output_text is not None:
        text = response.output_text
        if isinstance(text, str) and text.strip():
            return text
    # 2. Walk output array (list of message/reasoning items)
    if hasattr(response, "output") and response.output:
        parts = []
        for item in response.output:
            content = getattr(item, "content", None)
            if content is None and hasattr(item, "get"):
                content = item.get("content")
            if not content:
                continue
            if not isinstance(content, list):
                content = [content]
            for c in content:
                text = getattr(c, "text", None) if hasattr(c, "text") else None
                if text is None and hasattr(c, "get"):
                    text = c.get("text")
                if isinstance(text, str) and text.strip():
                    parts.append(text)
        if parts:
            return "\n".join(parts)
    # 3. Fallback: response may be dict-like
    if hasattr(response, "get"):
        output = response.get("output")
        if output and isinstance(output, list):
            for item in output:
                content = item.get("content") if isinstance(item, dict) else getattr(item, "content", None)
                if isinstance(content, list):
                    for c in content:
                        if isinstance(c, dict) and c.get("text"):
                            return c["text"]
                        if hasattr(c, "text"):
                            return getattr(c, "text", "") or ""
    logger.warning(
        "Could not extract text from Responses API response; using repr. "
        "Response type: %s, keys: %s",
        type(response).__name__,
        getattr(response, "__dict__", getattr(response, "keys", lambda: None)() or []),
    )
    return str(response)


class LLMClient:
    """OpenAI API client wrapper."""
    
    def __init__(
        self,
        api_key: Optional[str] = None,
        model: Optional[str] = None,
        temperature: float = 0.3,
        max_tokens: int = 4000,
        timeout: int = 60
    ):
        """
        Initialize LLM client.
        
        Args:
            api_key: OpenAI API key. Defaults to OPENAI_API_KEY env var
            model: Model to use. Defaults to OPENAI_MODEL env var or gpt-4-turbo-preview
            temperature: Temperature for generation (0.0-2.0)
            max_tokens: Maximum tokens in response
            timeout: Request timeout in seconds
        """
        self.api_key = api_key or os.getenv("OPENAI_API_KEY")
        if not self.api_key:
            raise ValueError("OpenAI API key not found. Set OPENAI_API_KEY in .env file")
        
        model_env = model or os.getenv("OPENAI_MODEL", "gpt-4-turbo-preview")
        # GPT-5.2 is a real model, use it directly
        self.model = model_env
        self.temperature = float(os.getenv("OPENAI_TEMPERATURE", temperature))
        self.max_tokens = int(os.getenv("OPENAI_MAX_TOKENS", max_tokens))
        self.timeout = int(os.getenv("OPENAI_TIMEOUT", timeout))
        
        # Initialize OpenAI client
        # Handle timeout as httpx.Timeout object for newer versions
        try:
            import httpx
            timeout_obj = httpx.Timeout(self.timeout, connect=10.0)
            self.client = openai.OpenAI(api_key=self.api_key, timeout=timeout_obj)
        except (TypeError, AttributeError):
            # Fallback for older versions
            self.client = openai.OpenAI(api_key=self.api_key)
        
        # Cost and token tracking
        self.total_cost = 0.0
        self.call_count = 0
        self.total_input_tokens = 0
        self.total_output_tokens = 0
        
        # Model pricing (per 1K tokens)
        self.pricing = {
            "gpt-4-turbo-preview": {"input": 0.01, "output": 0.03},
            "gpt-4": {"input": 0.03, "output": 0.06},
            "gpt-3.5-turbo": {"input": 0.0005, "output": 0.0015},
            "gpt-4o-mini": {"input": 0.00015, "output": 0.0006},
            "gpt-4o": {"input": 0.005, "output": 0.015},
            # GPT-5.2 (per 1M tokens: input $1.75, output $14)
            "gpt-5.2": {"input": 0.00175, "output": 0.014},
        }
        
        # Models that use the new Responses API (responses.create)
        self.models_using_responses_api = {
            "gpt-5.2",
        }
        
        # Models that require max_completion_tokens instead of max_tokens
        self.models_using_max_completion_tokens = {
            "gpt-4o-mini",
            "gpt-4o",
            "o1-preview",
            "o1-mini"
        }
    
    def call_llm(
        self,
        prompt: str,
        system_message: Optional[str] = None,
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
        response_format: Optional[Dict] = None,
        max_retries: int = 3
    ) -> Dict[str, Any]:
        """
        Call LLM with retry logic.
        
        Args:
            prompt: User prompt
            system_message: System message (optional)
            temperature: Override default temperature
            max_tokens: Override default max_tokens; pass 0 for no limit (API model default)
            response_format: Response format (e.g., {"type": "json_object"})
            max_retries: Maximum retry attempts
            
        Returns:
            LLM response as dictionary
            
        Raises:
            Exception: If all retries fail
        """
        messages = []
        if system_message:
            messages.append({"role": "system", "content": system_message})
        messages.append({"role": "user", "content": prompt})
        
        temp = temperature if temperature is not None else self.temperature
        # 0 or None = use default; pass 0 to mean "no limit" (do not send max_output_tokens)
        if max_tokens is None:
            max_toks = self.max_tokens
        elif max_tokens == 0:
            max_toks = 0  # sentinel: do not send param to API (model default applies)
        else:
            max_toks = max_tokens
        
        # Check if model uses new Responses API
        model_name = self.model.lower()
        use_responses_api = any(
            model_key in model_name for model_key in self.models_using_responses_api
        )
        
        # Retry logic with exponential backoff
        last_error = None
        for attempt in range(max_retries):
            try:
                logger.info(f"LLM API call (attempt {attempt + 1}/{max_retries})")
                _flush_logs()
                start_time = time.time()
                
                if use_responses_api:
                    # Use new Responses API for GPT-5.2
                    # Responses can be large (e.g. 6k+ tokens); use longer timeout so we receive
                    # the full response instead of timing out and retrying (each retry = new billable request).
                    request_timeout = max(self.timeout, 180)  # at least 3 min for big JSON
                    full_prompt = prompt
                    if system_message:
                        full_prompt = f"{system_message}\n\n{prompt}"
                    
                    params = {
                        "model": self.model,
                        "input": full_prompt,
                        "reasoning": {
                            "effort": "none"  # Default: faster, lower latency
                        },
                        "timeout": float(request_timeout),
                    }
                    if max_toks is not None and max_toks != 0:
                        params["max_output_tokens"] = max_toks
                    
                    # Add response format if JSON needed (Responses API uses text.format)
                    if response_format and response_format.get("type") == "json_object":
                        params["text"] = {"format": {"type": "json_object"}}
                    
                    logger.info(f"Sending request to OpenAI Responses API (timeout={request_timeout}s, model={self.model})")
                    _flush_logs()
                    response = self.client.responses.create(**params)
                    logger.info("Response received from API, extracting content...")
                    _flush_logs()
                else:
                    # Use traditional chat.completions API
                    use_max_completion_tokens = any(
                        model_key in model_name for model_key in self.models_using_max_completion_tokens
                    )
                    
                    params = {
                        "model": self.model,
                        "messages": messages,
                        "temperature": temp,
                    }
                    if max_toks is not None and max_toks != 0:
                        if use_max_completion_tokens:
                            params["max_completion_tokens"] = max_toks
                        else:
                            params["max_tokens"] = max_toks
                    
                    if response_format:
                        params["response_format"] = response_format
                    
                    response = self.client.chat.completions.create(**params)
                
                elapsed = time.time() - start_time
                self.call_count += 1
                
                # Extract response based on API type
                if use_responses_api:
                    content = _extract_responses_api_content(response)
                    # Get token usage (Responses API structure)
                    if hasattr(response, 'usage'):
                        input_tokens = getattr(response.usage, 'input_tokens', 0)
                        output_tokens = getattr(response.usage, 'output_tokens', 0)
                    else:
                        input_tokens = 0
                        output_tokens = 0
                else:
                    # Chat completions API structure
                    content = response.choices[0].message.content
                    input_tokens = response.usage.prompt_tokens
                    output_tokens = response.usage.completion_tokens
                
                # Calculate cost and accumulate tokens
                cost = self._calculate_cost(input_tokens, output_tokens)
                self.total_cost += cost
                self.total_input_tokens += input_tokens
                self.total_output_tokens += output_tokens
                
                logger.info(
                    f"LLM call successful: {input_tokens} input + {output_tokens} output tokens, "
                    f"${cost:.4f} cost, {elapsed:.2f}s"
                )
                _flush_logs()
                
                # Parse JSON if response_format is json_object
                if response_format and response_format.get("type") == "json_object":
                    try:
                        return json.loads(content)
                    except json.JSONDecodeError as e:
                        logger.warning(f"Failed to parse JSON response: {e}")
                        logger.debug(f"Response content: {content[:500]}")
                        # Try to extract JSON from response
                        return self._extract_json(content)
                else:
                    return {"content": content, "raw_response": response}
            
            except (openai.RateLimitError, openai.APIError) as e:
                last_error = e
                wait_time = (2 ** attempt) * 1  # Exponential backoff
                logger.warning(f"API error (attempt {attempt + 1}), waiting {wait_time}s before retry: {e}")
                time.sleep(wait_time)
            
            except openai.APITimeoutError as e:
                last_error = e
                logger.warning(f"API timeout, retrying...")
                time.sleep(1)
            
            except Exception as e:
                last_error = e
                elapsed_attempt = time.time() - start_time
                logger.error(
                    f"LLM API error (attempt {attempt + 1}/{max_retries}, waited {elapsed_attempt:.1f}s): "
                    f"{type(e).__name__}: {e}"
                )
                _flush_logs()
                if attempt < max_retries - 1:
                    wait_time = (2 ** attempt) * 1
                    logger.info(f"Retrying in {wait_time}s...")
                    _flush_logs()
                    time.sleep(wait_time)
                else:
                    raise
        
        # All retries failed
        raise Exception(f"LLM API call failed after {max_retries} attempts: {last_error}")
    
    def _calculate_cost(self, input_tokens: int, output_tokens: int) -> float:
        """Calculate cost based on token usage."""
        pricing = self.pricing.get(self.model, self.pricing["gpt-4-turbo-preview"])
        input_cost = (input_tokens / 1000) * pricing["input"]
        output_cost = (output_tokens / 1000) * pricing["output"]
        return input_cost + output_cost
    
    def _extract_json(self, text: str) -> Dict[str, Any]:
        """Try to extract JSON from text response."""
        # Try to find JSON object in response
        start_idx = text.find("{")
        end_idx = text.rfind("}")
        
        if start_idx != -1 and end_idx != -1 and end_idx > start_idx:
            json_str = text[start_idx:end_idx + 1]
            try:
                return json.loads(json_str)
            except json.JSONDecodeError:
                pass
        
        # Fallback: return as content
        return {"content": text, "error": "Failed to parse JSON"}
    
    def get_stats(self) -> Dict[str, Any]:
        """Get usage statistics."""
        return {
            "call_count": self.call_count,
            "total_cost": self.total_cost,
            "total_input_tokens": self.total_input_tokens,
            "total_output_tokens": self.total_output_tokens,
            "model": self.model,
        }
    
    def reset_stats(self):
        """Reset usage statistics."""
        self.total_cost = 0.0
        self.call_count = 0
        self.total_input_tokens = 0
        self.total_output_tokens = 0


# Singleton instance
_llm_client: Optional[LLMClient] = None


def get_llm_client(**kwargs) -> LLMClient:
    """Get singleton LLM client instance."""
    global _llm_client
    if _llm_client is None:
        _llm_client = LLMClient(**kwargs)
    return _llm_client
