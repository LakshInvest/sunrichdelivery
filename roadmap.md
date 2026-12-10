# Roadmap — Sunrich Team

## Phase 4 — Remaining parity and release readiness
- [x] Inspected all 24 accessible workspace projects, local configuration and Supabase access; no isolated Sunrich environment discovered, management access still refused. No production test transactions permitted.
- [x] Added Outstanding, transporter directory/forms and dated-price history/actions; corrected proof permissions/fallback, stale transporter IDs, exact atomic bulk dispatch, answered ticket state and premature hidden-page queries. Remaining administration/document/request parity is explicitly partial in the Phase 4 report; no business writes submitted.
- [x] 162 tests pass across 36 files; build OK. Nine fresh role logins; 60 loaded-state visits at 360/390/430/820px and 16 post-fix repeats, with no settled overflow/alerts/runtime errors. Offline/reconnect save state verified without submission.
- [x] Delivered Phase 4 acceptance matrix and exact partial-workflow, staging, unavailable-role, language, Android and publishing limitations; full parity release is not recommended.
- [ ] Isolated end-to-end transactions and backend write verification: blocked by missing staging access and authorized test fixtures.
- [ ] Physical Android and unavailable roles: blocked by missing device and assigned accounts.

## Phase 3 — Close remaining CC gaps safely
- [x] Checked accessible workspace projects and local QA/staging configuration; no isolated Sunrich environment was discovered. Supabase environment inspection is refused with SUPABASE_FORBIDDEN. Production lifecycle writes remain blocked.
- [x] Compared CC source contracts and implemented bank upload/matching, cash/cheque actions, receipt cancellation/reallocation/history, opening imports/jars, invoice cancellation/notes, fleet records, role administration, customer statements, scheme drill-down and Excel/PDF/Tally exports. Full parity remains partial; commercial CRUD and other gaps are explicitly listed in the Phase 3 report. No business writes or schema changes were submitted.
- [x] 148 tests pass across 33 files; latest build passes. Nine authorized roles exercised in 104 read-only visits at 390/430/820px: 89 loaded-state checks confirmed, 15 timing-inconclusive; no overflow, alerts or runtime errors observed. Real report Excel/PDF downloads verified. Driver/Loader still unregistered; separate Stock/OUTLET/admin and physical Android unavailable.
- [x] Delivered the Phase 3 CC vs Team matrix and exact partial-implementation/deployment notes.
- [ ] Full lifecycle, financial/stock writes and integration validation: blocked by no discovered isolated environment, missing authorized fixtures, and forbidden Supabase management access.
- [ ] Administrative live verification and remaining commercial administration: no authorized settings/super-admin account is available; OUTLET/separate Stock and physical Android verification need assigned accounts/hardware.

## Phase 2 — Command Center parity and safe verification
- [x] Audited CC contracts; added customer create/edit/assignment/approval/documents, manual receipt allocation, opening balances, reconciliation, bill details/PDF actions, notes decisions, configured GST actions, ticket create/attachments, and 23 backend-defined reports. Parity is partial, not complete.
- [x] Fixed Finance receipt access, nested-route gates, aggregated product stock checks, invoiced-part allocation lock, dispatch stage guard and delivery upload guard. No schema, permissions, settings or business records changed.
- [x] Verified nine saved authorized roles, 102 role/page visits at 390/430/820px, seven Manager area switches, all 23 report reads, populated-report/customer CSV downloads and offline/reconnect display. All 129 tests pass; build passes.
- [x] Safe lifecycle blocker documented: no isolated environment or approved stock/financial test fixtures; MFOR/26-27/00001 untouched. QA Driver/Loader login returns unregistered; OUTLET and separate Stock accounts unavailable; physical Android not tested.
- [x] Delivered role matrix and exact partial-workflow, data-change and deployment notes. Remaining CC capabilities are listed in the Phase 2 report and are not claimed complete.

## Mobile Command Center corrections
- [x] Compared CC permissions, route modules, order/finance/stock/ticket contracts and product category relationships; corrected authorization, role loading/switching, header and real category labels.
- [x] Corrected unauthorized navigation/actions, hidden-row errors, CC finance decisions, allocation aggregation, order pagination and upload waiting; added authorized customer/bill/receipt/ticket/report/all-order access. No financial, stock, order, schema or permission records changed.
- [x] All 113 tests passed; nine supplied roles signed in, Manager switched seven areas, real catalogue names/filtering and phone/tablet/module reads verified. Full CC parity remains incomplete; detailed report lists missing workflows without claiming them complete.
- [ ] Full lifecycle verification requires safe dedicated test records, not MFOR/26-27/00001; OUTLET and physical Android checks require a suitable assigned account/device.

## Prompt-56/57 — One Sunrich Team app
- [x] Rebranded visible app and Android name while preserving app id, backend URL, authentication, offline photos, push and legacy role flows; new Team web/icon artwork.
- [x] Permission-driven Home / Work / Stores or Orders / Alerts / Me shell, role switching, global search, Indian formats, live refresh and offline action safeguards.
- [x] Salesman and ASM sales, stores, ordering, team and shared order/store detail flows using existing RPCs only. Created sole test order MFOR/26-27/00001; Sales desk sent ₹100 rate.
- [x] Sales desk, Finance, Allocation, Dispatch, Delivery desk, Stock, Manager and Copacker screens/actions using existing RPCs only; legacy gate retained and driver/loader hidden without roles.
- [x] 90 tests plus typecheck; 390px Salesman/ASM/Finance/Dispatch Home/Work/detail and tablet Homes checked. Report and screenshots saved.
- [ ] Full quote → customer payment → allocation → dispatch → delivered lifecycle not exercised; no bill or receipt created. Finance/Dispatch parent-order read at quote stage returns "Cannot coerce the result to a single JSON object". Bill generation/GST workflows, delivery signature and detailed approval fields remain partial. Physical Android and Hindi/Marathi role sweeps not run.

## Prompt-55 — Custom Supabase browser domain
- [x] Pin the generated browser client to the custom public URL and retain an independent Vite environment override; keys, backend data and live-site APK address unchanged.
- [x] Repair stored storage/branding links and add api.sunrich.in to Android navigation; no rebuild for fetch/websocket traffic.
- [x] Browser REST/photo HTTP 200, actual app signed-photo request uses api.sunrich.in, realtime websocket opens, no default-domain requests or runtime errors. Regression tests cover legacy environment values and URLs; build clean. Report saved.
- [ ] Full sign-in verification blocked: existing QA Driver 2 is reported unregistered by the unchanged server lookup; requires a currently registered staff account. Physical Android checks and actual Lovable regeneration not run.

## Prompt-54 — Payment completion and cash hand-over
- [x] Trace TRP/261117/0002 read-only: customer-app ₹1600 UPI receipt posted before loading, allocated to invoice; due zero skipped driver collection correctly. COD cash expectation stale; ₹880 hand-over unsupported by trip cash.
- [x] Require recorded COD payment, eligible khata, or partial amount/reason; retain FREE/credit and sync behavior. Server end guard rejects unresolved payment.
- [x] Cash hand-over from cash collections minus cash expenses; persist mismatch reason.
- [x] Hindi 360px QA: Done redirects to payment; reasonless partial blocked, ₹300 + reason saved; ₹250 hand-over against ₹300 requires reason. 74 tests, report/screenshots saved; no APK rebuild.
- [ ] Physical APK check unavailable without Android hardware; live khata save not repeated this round. QA trip and hand-over await normal office confirmation.

## Prompt-53 — Sync reporting and FREE lines
- [x] Report queue changes and online two-minute heartbeats through existing driver_report_sync; report zero after replay, never block work.
- [x] Loader FREE quantities/tags; driver scheme/replacement labels and line-total-based amounts, with regression tests.
- [x] Hindi 360px QA Driver 2 mixed paid/FREE load (3 paid + 1 FREE) → deliver → collect ₹480 offline → online reports 1 then 0; no sellable stock movements. Screenshots and APK requirement table saved.
- [ ] Physical APK airplane mode — Android hardware unavailable; browser offline/reconnect passed. Replacement-only delivery not separately exercised end-to-end.

## Prompt-50 — Feature Index gaps
- [x] Arrival GPS/reason and no-location bypass; offline queue and fresh offline reopening; current-bill-first collection (₹480 + ₹120 old dues).
- [x] Monthly driver account and handover summary, SOS dial link, saved product reasons/photo and diesel litres (₹200 / 2 litres).
- [x] Customer crates (20 − 5 + 2 = 17), separately received expired return (1 scrap, zero sellable-stock movements), four settings restored to defaults.
- [x] Hindi 360px QA Driver 2 checks, QA Loader receiving, 57 tests and screenshot/inventory report.
- [ ] Physical APK airplane mode and dialer — Android hardware unavailable. Cashier-confirmed FIFO settlement and settled-trip/pagination stress test remain unverified; Supabase management connection expired during final checks.

## Prompt-20 follow-ups
- [x] Follow-up sweep: read driver/loader/guard/cashier/list subscriptions, role counts, offline replay, payment/receipt/settlement/proof functions and photo job. All subscribed tables published; role counts now use realtime with their original 30-second fallback. 108 phone/desktop light/dark page checks, no runtime/subscription errors; completed payment stops correctly show done, not a second save. External office/customer UI and physical APK not exercised. 34 tests passed; no records/settings/permissions changed in sweep.
- [x] QA Loader has Dispatch/Loader/Security; missing Dispatch/Security restored and verified.
- [x] Previous delay was fallback: trip_expenses missing from publication rejected the combined subscription. Enabled it; two-browser gate-to-driver update 0.513s, event source realtime; fallback unchanged at 15s.
- [x] Cheque ₹160/photo/number, Bank ₹160/reference, guard mobile/PIN/selfie, and start selfie/six vehicle checks/photo saved through screens and read back. Bank tc_mode constraint widened to include bank. Selfie/check switches restored OFF; temporary QA Driver Security role removed.
- [x] Short results table prepared; no publishing performed.
- QA cleanup: payment trip f2000000-0000-4000-8000-000000000003 ended, gate-in and returns recorded (cashier settlement pending); empty timing trip 5ef5a8ec-842d-4f2e-8ed7-07a47f963741 gate-out recorded, not started. QA Loader is the latest guard after handover. Real trip untouched.

## Nov 17 one-task screens
- [x] Driver: separate routed home, gate pass, start, next stop, goods/counts, proof/photo/signature, payment modes/office, done, stops, end, handover and enabled extras.
- [x] Loader: separate loading/counts and returns/counts; Guard: separate scan/result, entry, exit and menu tasks.
- [x] Scoped realtime updates, immediate action refresh, foreground/network recovery and 15-second fallback; native foreground dispatches focus.
- [x] Hindi 360×780 full two-stop trip, credit skip, cash handover/settlement; extra trip split payment, office approval, expense/SOS/pickup/spot saves; QA trips settled and real trip untouched. 31 tests passed.
- [x] Guard-to-driver timing corrected in Prompt-20: 0.513s via realtime in two browsers at Hindi 360×780; previous delay was fallback recovery.
- [x] UPI QR rendered in split-payment QA; ₹60 cash + ₹100 UPI saved. Temporary QA Loader Security membership removed after gate tests; visitor/parcel exit and problem save passed.
- [ ] Physical native scanning/device checks require Android hardware. Cheque/bank and optional selfie/check saves passed browser QA in Prompt-20.

## Customer-style login (Nov 16, no SQL)
- [x] Photo and appearance settings with cached images; white content-height card for every login step. Anonymous app_settings returns no rows; narrow publicLoginAppearance exposes only the three branding fields, no SQL.
- [x] Phone-language login, no language switch; transparent native status bar code on login.
- [x] Mobile/PIN/OTP at 360×640, 390×844, 412×915 passed Android Chromium emulation; keyboard-height simulation, real QA PIN sign-in, settings/image cache and 11 tests passed. Publishing requested.
- [ ] Physical APK status bar and keyboard check — requires an Android device; browser emulation cannot verify native chrome.

## Nov 16 fix round (no SQL)
- [x] Separate OTP/PIN errors and recover expired OTP locks with server-side code replacement; no SQL.
- [x] Replace web icons, including safe-zone maskable and in-app icon. Existing public icons overwritten; no offline HTML page or app-shell service worker exists. Historic CDN wordmarks retained for previous deployments; native APK artwork unchanged.
- [x] Nine regression tests; real QA PIN sign-in and controlled PIN/OTP lock + 30-second resend UI checks passed. Publishing requested after final checks.
- [ ] Real WhatsApp locked-code recovery confirmation — requires the staff member to receive and enter the replacement code; not exercised against live OTP rows.

Prompt-3 (rename + login redesign + phone fit): complete.
Prompt-4 (login security + vehicle-check languages): complete.
Prompt-5 (WhatsApp OTP delivery via AiSensy): code complete, tested; awaiting user's receive-and-verify confirmation.

## Prompt-4 Stage 1 — Login security
- [x] Removed the mobile-only token path (staffOtpLogin returned a magic-link
      token for a bare mobile number). Replaced by staffRequestOtp + staffVerifyOtp:
      6-digit code stored hashed (sha256), 5-minute validity, single use,
      5 wrong tries → 15-minute lock (otp_requests.locked_until), no code/token
      ever returned before verification.
- [x] PIN path unchanged: check_pin enforces trusted device + 5 wrong tries → OTP.
- [x] login_without_otp honored from the DB flag and audited (audit_logs,
      action login_without_otp) on both the PIN and OTP paths.
- [x] Tests run (browser + DB): bare mobile → no token; wrong OTP ×4 → countdown;
      5th → locked 15 min (locked_until verified); correct OTP → signed in;
      wrong PIN ×5 → locked; correct PIN on trusted phone → signed in. Test rows cleaned up.
## Prompt-5 — WhatsApp OTP delivery via AiSensy
- [x] sendOtpWhatsapp wired at the former "Delivery hook" in
      src/lib/staff-login.functions.ts: reads AISENSY_API_KEY +
      AISENSY_OTP_CAMPAIGN (badiyouserlogin) project secrets (never hard-coded),
      POSTs to backend.aisensy.com/campaign/t1/api/v2, templateParams [otp],
      copy-code button parameter sent with EVERY call (AiSensy reports success
      even when WhatsApp later rejects a Url button without parameters, so the
      old retry-on-rejection path was removed).
- [x] Rate limit: max 3 sends per mobile per 15 min → err.too_many_codes,
      checked before any send.
- [x] Send failure consumes the stored code and shows err.otp_send_failed
      ("Could not send the code. Try again.", EN/HI/MR); failure reason logged
      server-side without the code or key.
- [x] Tests (browser + DB): planted-code verify → signed in as Owner;
      real send to 8698340766 accepted (row stored unconsumed, no error shown);
      3 planted rows → 4th request refused with the too-many message, no new
      row. Test rows cleaned up.
- [ ] User confirmation pending: read the code on WhatsApp and type it in the
      preview (Resend issues a fresh code; the 08:19 UTC code expires at 08:24).
- Note: profile +918698340766 was flipped from customer to staff (was
      user_type 'customer', full_name was '8698340766') so the team app can
      deliver to it; it has no team roles yet.

## Prompt-4 Stage 2 — Vehicle-check names in EN/HI/MR
- [x] SQL prepared, NOT run (user runs it): database/20261101_043_vehicle_check_item_names.sql
      (vehicle_check_item_names: en unique, name_hi, name_mr, seeded with the six
      current items; read-only for authenticated).
- [x] App reads the table and falls back to English when a translation is empty
      or the table is missing (useVehicleCheckNames in driver-parts.tsx).

## Delivery v2 (Prompt-5) — one part per run
- [x] 1. Login, PIN and profile
- [x] 2. Trip chain: Do later, Full/Part/None + Ask office (wait + no-reply rule), loader count-difference reason flagged, unload/returns with stock back + difference flag. Tested end to end on QA trip TRP/261102/0019. Office answers via pending_ask_office + answer_ask_office (permission ask_office:answer); Command Center screen still to build.
- [ ] 3. Security extras (entry/exit/parcels/problem/register/change guard/material pass)
- [ ] 4. Offline queue + final full test

## QA clean-up list (all labelled QA-TEST)
- Orders MFO/26-27/00001, 00002 (approved, cannot be cancelled), 00003–00009
- Trips TRP/261102/0019, TRP/261102/0020; vehicle QA-MH24-0001
- Credit note MFCN/26-27/00001 (pending, QA)

## Open
- [x] App icon swap — icons copied into assets
- [x] Part 3 Security extras — home redesign, Entry (types, parcels), Exit, Problem, Register, Change guard, Material pass scan done

## Part 3 — Security extras
- [x] 1. Entry + Inside-now exit list (+91 search, STAFF tag) — tested as QA Loader
- [x] 2. Parcels + Problem
- [x] 3. Register with filters + Change guard (PIN + selfie)
- [x] 4. Material pass scan (needs one QA test pass)

## Prompt-6 — v3 simple rework (driver, loader, guard, photos)
- [ ] Part 1 Driver incl. Payment — done: Hindi default, one-tap goods, big amount + mode buttons, order mode pre-picked, old dues + Add, UPI ref optional, Split (cash+UPI), 4-box OTP, auto-open next stop after payment. Left: Udhaar, Map/Call card (needs customer phone), challan PDF, stop-removed alert
- [x] Part 2 Loader (All loaded / All received, change count + reason, stop-removed alert) — chain tapped on TRP/261104/0027, settled ₹340
- [x] Part 3 Guard (SCAN, Entry, Exit, Vehicles out, menu Problem/Change guard; remove register screen) — tapped with QA Loader, 72-screen sweep clean
- [x] Part 4 Photos compression + expiry, 2 am IST clean-up job, backup list/ZIP, 7-day notice, offline chip
- [ ] Full QA tap test at 360/390/412 × HI/MR/EN, one Pass/Fixed/Fail table

## Nov 16 Home and Profile cleanup (no SQL)
- [x] Unified role cards and live existing-data counts; per-user last-role selection and explicit chooser from Profile.
- [x] Single profile card, full role list, language segments, app info and confirmed sign-out.
- [x] Real QA Driver sign-in opens /driver directly; Profile/chooser at 360/390/412, saved-role return, sign-out cancel/confirm passed; 24 tests passed and compilation clean. Publishing requested after checks. Multi-role live account not exercised; selection policy covered by tests.

## Prompt-23 customer-app look
- [x] Tokens, fonts, buttons, chips, loader, empty state
- [x] Launch screen with /launch-delivery.webp slot
- [x] Profile card + menu rows
- [x] Bottom tabs on role homes; guard Register; loader Returns; driver Trips
- [x] Today / Purane filters, summary cards
- [ ] Delivery brand photo (waiting on user)

## Prompt-25/30 guard rework
- [x] Entry: person, supplier vehicle + new driver + challan, parcel (now asks courier mobile), pre-invited — tested 360/412 Hindi.
- [ ] Blocked screen — not tested: QA staff lack permission to create a block; needs an admin to add one in Command Center.
- [x] Old guard pages re-checked (scan unknown code, vehicles out, problem, change guard, register, exit); QA visitors marked out.
- [ ] Scan gate out/in, pickup, material pass with real codes — need an active QA trip/pickup/material pass.
- [ ] Items 3–9 (exit card, register timeline, gate-out-missing, loader rework, shared photo/forms, CC appearance, leftovers).

## Prompt-25/31 items
- [x] 3 Guard Exit: list with photo, name/vehicle, type chip, in time, search; full card with details, "दे दिया" for parcels. Optional exit-goods photo saved (gate_out_goods, 30 days).
- [x] 4 Register timeline + filters + date (gate_register_timeline)
- [x] 5 Vehicles out incl. gate-out-missing trips ("गेट-आउट नहीं हुआ" chip, reason chips required on अंदर आई) — UI tested 360/412 Hindi with a sample row; no real such trip exists to test live
- [x] 6 Loader rework — crates now trip-level (planned/loaded/returned + reason); returns tested with real rows on QA-TEST PROMPT20 trip
- [ ] 7 Shared photo tile / chips everywhere
- [ ] 8 Appearance from Command Center
- [~] 9 Leftovers: splash images compressed to 100 KB (done); gap, EmptyState, role names open
- [ ] Final QA data + SCAN tests (gate out/in, pickup, material pass)

## Prompt-46 profile corrections
- [x] Camera/gallery sheet, shared cropper, Base64 Android conversion and restored-result handling.
- [x] Own-name edit (two letters), own-photo removal and immutable history; current identities in Register/QR/scan.
- [x] Hindi 360px real QA gallery/crop/save/remove/name/QR/manual scan/Register checks; native bridge and cropper path tests; screenshots saved. QA name restored; test photo removed, history retained.
- [ ] Physical Android camera/gallery and process-recreation check — Android device unavailable in sandbox.
