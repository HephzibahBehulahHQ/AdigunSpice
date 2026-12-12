# Existing HB product implementations

The owner supplied the product repositories on 12 December 2026 and directed reuse. Repository trees were inspected; detailed source review focused on the applicable account, trial, BOT and localization modules rather than unrelated engineering models. Source revisions/hashes of adapted modules are recorded in HB_REUSE_SOURCES.json.

| Product | Applicable code found | Adoption decision |
| --- | --- | --- |
| AdigunSimulator | Product account lifecycle/rechecks, four-locale catalog, circuit-aware live copilot | Reuse lifecycle and localization patterns; adapt domain tools to the native SPICE document model |
| AdigunSPs | Account Worker/client, product password/email verification, BOT builders/tools/verifier, locale UI | Reference for actual workspace action/approval contracts; preserve independent product membership |
| AdigunElectroCAD | Account Worker, product-account service, live copilot, analyzer/window helpers and tests | Compatible patterns; do not copy its CAD-specific models or provider state |
| AdigunLightDesign | Account client/dialog, four-locale messages, debounced live state feed and calm suggestion engine | Reuse generic observation/rate-limit patterns with a SPICE analyzer |
| AdigunOscilloscope | Atomic persistent 240,000 ms guest lease backend, strict transport/provider adapter, migration and nine focused tests | Adapted into the Adigun Spice namespace; its source explicitly says the backend candidate is not deployed |
| adigunEplanAI | Account/BOT Workers, account panel, verified-session schemas and tests | Reference for server product authorization and UI integration; its document model is not substituted |
| AdigunPowerLab | Account UI/controller, translated common vocabulary, BOT window geometry and project-session store | BOT helpers and applicable four-locale vocabulary copied/adapted locally; account UI is a reference for the next integration |
| AdigunAiAutoCad | Account Worker/UI and account tests | Existing account-shell reference |
| AdigunCabinLighting | Account Worker, native Studio account lifecycle, restoration tests and product config | Existing account/session restoration reference |
| AdigunMultiEditor | Product-aware BOT capability contract, circuit copilot and browser checks | Existing native-tool adapter reference |
| AdigunPanelMaster | No reusable application source found at main | No placeholder implementation adopted |
| AdigunSpice | Current native fork and product integration branch | Target product; preserve its original SPICE engine and edit APIs |

## Adaptation already made

- Product-scoped account core and strict edge/provider transport from Oscilloscope, with new Adigun Spice cookie, RPC and schema names. The allowed product Origin is explicit configuration, not a guessed production domain.
- Product-scoped SQL migration prepared for review only. No database statement, provider change, credential provisioning or deployment has been executed.
- Nine adapted backend tests pass using actual encryption and in-process provider/store fixtures. They verify exact lease duration, concurrent/replayed claims, expired and forged tickets, strict origins/routes/body bounds, provider errors, password/email-verification protocol and sign-out. No real email is sent. This is not a live-service receipt.
- PowerLab BOT window/session helpers are reused with Adigun Spice storage/event names. Three focused adaptation tests pass for project isolation, geometry/persistence and imported vocabulary.
- Applicable existing English/German/Yoruba/Nigerian Pidgin translations are copied as data. This subset does not establish complete SPICE UI localization, and no incomplete language selector is advertised.

## Required integration boundary

These products supply useful code, not shared user databases or deployment secrets. Adigun Spice retains independent product membership, proofs, session authority and project access. No existing product provider, account store or endpoint is connected. Spice requires its own independently configured provider and must never treat another product's session as authorization.

The account backend remains a prepared candidate until its product-scoped schema/configuration and real provider/hosted tests are complete. The current development Studio is not represented as a deployed trial-gated service. The BOT helpers are not represented as a working connected AI service before its native adapter/provider are integrated and verified.

Owner clarification: all other products are references only. Their service addresses/configuration are not defaults for Spice. No other product connection is enabled or required.
