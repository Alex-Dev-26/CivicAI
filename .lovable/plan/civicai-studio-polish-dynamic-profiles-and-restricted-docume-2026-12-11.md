# CivicAI studio polish, dynamic profiles and restricted document assistance

## Scope and decisions

Implement the uploaded brief with the approved frontend audio fixes and restricted handwriting reader. Leave Bojan’s Python service untouched. Keep shared-file edits minimal and preserve the existing AI provider, retrieval, citation and privacy pipeline.

Use browser A4 Print / Save as PDF for current-document and whole-packet export, not a new PDF-rendering library. The browser print dialog is required; this is not a silent one-click PDF download.

The current working branch is `edit/ast-VPSWZFMF`, not the branch named in the brief. Work on the platform’s branch without switching branches or touching main. The user has explicitly authorized the audio-client/frontend exceptions; do not extend that authorization to Python or unrelated teammate-owned work.

## 1. Verification and privacy foundation

- Recheck current diagnostics and fix the three reported frontend/client test typing errors as part of the authorized audio scope.
- Read live sign-in settings before changing them. If email sign-in is disabled, enable it in Lovable Cloud; permit signup only if it is actually blocked. Keep email confirmation on. Do not adopt the brief’s unverified dashboard diagnosis.
- Remove the confirmed `user.id` encryption-secret fallback in `persistMerged`. Require a genuine browser-held secret and an unlocked vault for cloud saves; prevent a locked profile from overwriting its encrypted contents.
- Clearly distinguish temporary local profile edits from encrypted cloud saves. Anonymous details stay only in React memory, with no plaintext browser storage or server persistence.
- Inspect backward compatibility for existing encrypted envelopes. Preserve them unchanged if they cannot be unlocked safely; show a recovery/reset choice rather than silently replacing them.

## 2. Studio navigation and document controls

- Make studio `Назад` return to the start picker while retaining the user's current choices and entered values. Picker navigation back to chat remains separate.
- Use one entity-type state for ДОО, ДООЕЛ and ТП. Sync picker changes and in-document entity changes across all affected form wording and marks, including co-founder sections.
- Keep the square checkbox appearance but use mutually exclusive radio behavior and keyboard controls for the specified single-choice groups.
- Replace the EMBG overlay with 13 individual digit inputs. Support typing, paste, backspace and arrow navigation without moving the caret outside its cell. Preserve masking and local-only handling.
- Show every document actually included in the packet, rather than assuming six. Remove the strip’s clipping; wrap or adapt on narrow screens without clipping active rings or causing page overflow.

## 3. Dynamic profile and reviewed AI suggestions

- Extend the profile envelope with dynamic sections and items while preserving existing known field bindings for automatic form recommendations.
- Convert legacy flat profiles into sections after successful local decryption. No table/schema change is planned: store the extended structure inside the encrypted payload.
- Show all sections and support inline edit, item deletion, adding an item and clearing the profile. Make the temporary local profile accessible without mandatory sign-in.
- Add optional, validated `profile_updates` to the structured chat answer. Allow only known form-binding keys; arbitrary descriptive items must not become executable field bindings.
- Keep local sensitive extraction local. Never send plaintext vault contents to AI. Use existing sanitized chat content for semantic suggestions; sensitive identifiers must not be returned as AI profile facts.
- Merge proposals only after explicit review and confirmation. Do not silently overwrite existing values. Confirmed bound fields feed the existing gray form recommendations.
- Make save messages truthful: temporary in-memory save, locked/failed cloud save and encrypted cloud save must be visibly different outcomes.

## 4. Document AI bar and selected-text help

- Replace the bottom static action pill with a Macedonian document-question input and send control. Show a dismissible answer above it without leaving the studio.
- Add the floating Ask CivicAI action only for text selected inside the document. Attach the selection as a removable quote and focus the prompt.
- Send only the document title, non-personal template context, sanitized question and sanitized quote. Never send the whole filled form, wallet or profile as context.
- Reuse the existing research/verification and citation logic for document answers. Clearly label unverified general guidance and keep official requirements source-grounded.
- Handle pending, cancellation and error states without changing the active document or losing edits.

## 5. A4 export

- Put `Експортирај` below the document at the right, separate from the AI bar.
- Offer exactly two scopes: all compiled documents or the current document. Remove HTML export from the studio only; leave unrelated life-event downloads alone.
- Print the exact current filled and unfilled form state. Hide controls, selection popups, profile suggestions and AI UI from printed output.
- Verify Cyrillic, digit boxes, checkmarks and page breaks in both scopes. Retain crisp vector browser printing rather than screenshot capture.

## 6. Frontend read-aloud recovery

- Correct the reported client and test typing issues without changing the Python service.
- Inspect the current capability handling. Prefer real sidecar speech when available; do not represent silent local placeholder audio as successful speech.
- Offer browser speech synthesis when available, with explicit language/voice availability handling. Do not promise Macedonian speech on devices without a compatible voice.
- Keep EMBG sanitized before remote speech requests; handle stop, replay, failure and component cleanup. Explain unavailable speech plainly instead of leaving a dead-end button.

## 7. Restricted handwriting reader

- Verify the configured provider/model accepts image input using its documentation and a non-personal sample before enabling the feature. Unsupported configurations show an unavailable state rather than sending repeated failing requests or silently switching providers.
- Accept only non-personal or already-redacted images. Require a local preview and explicit confirmation before any upload; reject raw identity-document use and explain that masking text does not remove identifiers inside pixels.
- Validate image type and size server-side, avoid storing images or logging their contents, and keep the reader separate from automatic chat attachments.
- Return bounded structured extraction results with uncertainty clearly shown. Require review/correction of the text and a separate confirmation before proposing profile additions.
- No guarantee of cursive Cyrillic accuracy. If the configured model cannot be verified or credentials are unavailable, keep this task blocked and document the exact requirement.

## Technical boundaries

Keep server AI work in `src/lib/civic-ai.functions.ts` using the existing official OpenAI-compatible SDK and environment-selected models. Preserve zero retries, embedding cache, 1200 ms embedding timeout, keyword fallback, server timing and source-number citation resolution. Do not add an AI Gateway integration.

Primary presentation changes: `BusinessDocumentStudio.tsx`, `OfficialBusinessForms.tsx`, `ProfileMenu.tsx`, `ProfileSavePrompt.tsx`; minimal hooks in `Chat.tsx` and authorized audio controls. Profile changes: `citizen-profile.tsx`, `profile-vault.ts`, `profile-extractor.ts`. Never hand-edit generated files, change shared life-event types or modify the frozen catalog/schema.

## Verification and completion

- Add focused regression tests for entity synchronization, radio exclusivity, digit editing/paste, navigation, profile migration and deletion, locked-vault save protection, confirmed-only suggestions, sanitized document context, reader validation and audio fallback.
- Run the repository tests with worker limits and check the latest platform typecheck diagnostics. Run the production build separately without overlapping heavy checks.
- Exercise studio navigation, profile edits, suggestions, selected-text questions and both print scopes in the running browser, including narrow screens. Check actual generated PDFs and use only non-personal fixtures.
- Test live AI and reader behavior when the configured service is available. Report any unavailable provider, voice or sign-in verification explicitly rather than claiming it works.
- Update the task list, short human-facing documentation and technical rules to match the delivered behavior. Inspect git status, ensure no secrets or unrelated files are staged, and commit only this approved work.
