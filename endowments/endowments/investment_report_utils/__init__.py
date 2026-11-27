"""Investment Analysis Report - builds committee reports from Fund Documents.

Flow:  Fund Document PDF -> (Gemini via OpenRouter) -> Document Extraction JSON
       -> (Python, no AI) figures snapshot -> (Gemini) narrative -> Investment Report.
"""
