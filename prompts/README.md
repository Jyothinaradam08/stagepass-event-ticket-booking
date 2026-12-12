# AI Prompts & Conversation History

This directory contains the complete, unedited AI conversation history exported from **Google Antigravity** for the **StagePass Event Ticket Booking System** Incubyte assessment.

## Exported Session File

- [`transcript_full.jsonl`](./transcript_full.jsonl) — Complete raw Antigravity session transcript in JSON Lines (`.jsonl`) format, preserving every user prompt, tool invocation, and AI response from the assessment session without summarization or alteration. Only local machine paths were redacted to `<LOCAL_USER_HOME>` and `<LOCAL_WORKSPACE>` in accordance with the Incubyte assessment privacy guidelines.

## Notes for Reviewers

- Each line in `transcript_full.jsonl` is a standalone JSON object representing a turn/event in chronological order (`step_index`, `source`, `type`, `created_at`, and message/tool payload).
- See the `"My AI Usage"` section in the root [`README.md`](../README.md#my-ai-usage) for a summary of how AI was used alongside manual engineering, review, and verification.
