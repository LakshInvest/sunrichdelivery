# Mobile Command Center

- Mobile CC customer, receipt, note and reconciliation tasks reuse existing RPCs and caller-scoped table/storage access; record-list parents render Outlet with index/detail leaves so mobile navigation never replaces backend authorization.
- Mobile reports discover definitions from cc_report_list and execute cc_report with its declared filters; this prevents a separate simplified report implementation from drifting from Command Center.
- GST actions reuse the already deployed gst-docs integration only after gst_can_act checks and explicit confirmation; no new provider or privileged bypass is introduced.
- Bank matching, treasury, receipt reallocation, billing and fleet actions reuse exact CC contracts with caller-scoped access and confirmation; financial exports retain stored values and allocation drafts are user/order scoped and revalidated against current lines and stock.
- Pending payment proofs use proof-specific verification/rejection permissions and RPCs; order payment decisions stay separate so a linked approved order cannot hide an otherwise authorized pending proof.
