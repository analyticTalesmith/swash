---
id: log-viewer-observability-trace
name: Log Viewer and Trace
summary: The observability debugging surface — Grafana/Loki-style live-tailing log streams and Jaeger/Tempo-style distributed-trace waterfalls.
scope: component
appliesTo:
  - log viewer
  - observability
  - live tail
  - log stream
  - trace
  - span
  - trace waterfall
  - distributed tracing
  - log level
  - severity
  - grafana
  - loki
  - jaeger
  - opentelemetry
  - critical path
  - debugging
requirements:
  - id: log-level-severity-color-mapping
    rule: Map log severity to a fixed colour scale — critical/fatal to purple, error to red, warning to yellow/amber, info to blue, debug to grey, trace to light blue — derived automatically from a conventional `level`/`severity`-style field on each log line, not a colour the user must configure per source.
    when: Any log viewer rendering lines that carry a severity/level field.
  - id: live-tail-autoscroll-pause-on-interaction
    rule: Stop auto-scrolling the moment the user scrolls up or otherwise interacts with a live-tailing log pane — never force the viewport back to the bottom while they're reading an earlier line. Keep new lines arriving in the background rather than dropping them, and offer a visible, explicit "jump to latest"/resume control rather than leaving the user to guess whether the session is still live.
    when: Any log viewer streaming new lines in near-real-time (live tail / follow mode).
  - id: trace-waterfall-critical-path-highlight
    rule: In a trace-waterfall view, visually highlight the critical path — the specific chain of spans, from root to leaf, that actually drives the trace's total end-to-end duration — rather than rendering a plain nested Gantt bar chart where every span looks equally significant. Spans outside the critical path do not affect total latency, so leaving them visually undistinguished forces the user to manually reconstruct parent/child timing relationships to find what to optimise.
    when: Any distributed-trace waterfall/span view with 2+ levels of parent/child span nesting.
  - id: log-trace-id-correlation-pivot
    rule: Surface each log line's trace/span correlation identifiers as first-class fields, and offer a direct navigation path from a log line into its full distributed trace (and, from a span in a trace, to its associated log lines) — never require the user to manually copy-paste a trace ID between two disconnected tools to make this connection.
    when: Any log viewer and trace viewer that share the same underlying telemetry source (traces and logs from the same instrumented system).
  - id: repeated-log-line-dedup-collapse
    rule: "Collapse repeated log lines under a selectable similarity strategy: exact match, numeric fields ignored (such as IPs and latencies), or punctuation and whitespace signature match. Keep the true occurrence count visible."
    when: Any log viewer displaying a high-volume stream where the same line can repeat many times in quick succession.
defining:
  - log-level-severity-color-mapping
  - live-tail-autoscroll-pause-on-interaction
  - trace-waterfall-critical-path-highlight
  - log-trace-id-correlation-pivot
  - repeated-log-line-dedup-collapse
fitsPages:
  - dashboard
  - app
avoidPages:
  - landing
  - marketing
---

