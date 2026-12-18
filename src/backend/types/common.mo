module {
  // Nanoseconds since the Unix epoch (Time.now() returns Int).
  public type Timestamp = Int;

  // Default status endpoint path applied to records migrated from the
  // address-only shape. Retained for display/back-compat; no longer polled.
  public let defaultStatusEndpoint : Text = "/api/status";

  // An installation is shown Online when it reported within this window.
  // 5 minutes, in nanoseconds. Exposed to the frontend via getStaleThreshold.
  public let staleThreshold : Timestamp = 300_000_000_000;

  // Stable trap message returned to any caller that is not the owner/admin.
  // The frontend matches this text to distinguish "not the owner" from other
  // failures; keep it byte-for-byte stable.
  public let notOwnerMessage : Text = "Not authorized: owner sign-in required";

  // Uptime graph window: the last 24 hours, in nanoseconds. The graph and the
  // retained report history both cover exactly this span.
  public let historyWindow : Timestamp = 86_400_000_000_000;

  // Hard cap on retained history entries per installation, so a device that
  // reports very frequently cannot grow the list without limit. At the 5-minute
  // cron cadence a 24-hour window holds 288 entries; 512 leaves headroom.
  public let maxHistoryEntries : Nat = 512;

  // One point in an installation's uptime history: when a report arrived and
  // whether that report marked the installation online.
  //
  // Append/prune rule (implemented in lib/installations.mo applyReport):
  //   - Every incoming report appends exactly one entry
  //     { at = Time.now(); online = <report outcome> }.
  //   - Entries older than `historyWindow` (now - at > historyWindow) are
  //     dropped, so the list only ever covers the last 24 hours.
  //   - The list is capped at `maxHistoryEntries` (oldest dropped first), so it
  //     cannot grow without limit even under a burst of reports.
  // Entries are stored oldest-first.
  public type ReportHistoryEntry = {
    at : Timestamp;
    online : Bool;
  };

  // A registered Pi-Star installation plus its latest pushed report.
  // Stored shape is unchanged by the owner-gating feature: the owner is
  // identified by the authorization admin role, not by a field on this record.
  //
  public type Installation = {
    id : Nat;
    name : Text;
    address : Text; // base address: scheme + host [+ optional port]
    statusEndpoint : Text; // legacy path, kept for display only
    note : Text; // empty when absent
    online : Bool; // derived: lastReportAt > 0 and now - lastReportAt <= staleThreshold
    lastSeenAt : Timestamp; // last successful report time; 0 when never reported
    lastCheckedAt : Timestamp; // legacy poll time; 0 when never polled
    lastError : Text; // legacy poll error; empty when none
    createdAt : Timestamp;
    reportToken : Text; // unguessable token; report URL is /report/<reportToken>
    lastReportAt : Timestamp; // last report time; 0 when never reported
    reportedStatus : Text; // optional status text from the last report; empty when absent
    reportedHostname : Text; // optional hostname from the last report; empty when absent
    reportedVersion : Text; // optional version from the last report; empty when absent
    history : [ReportHistoryEntry]; // bounded 24h report history, oldest-first; [] when none
  };

  // Public, owner-safe projection of an Installation. Returned by the public
  // listInstallations query to every caller (signed in or not). It carries the
  // status fields the dashboard needs and deliberately OMITS reportToken, so
  // the report URL and cron command can never be read by a signed-out visitor.
  public type InstallationView = {
    id : Nat;
    name : Text;
    address : Text;
    statusEndpoint : Text;
    note : Text;
    online : Bool;
    lastSeenAt : Timestamp;
    lastCheckedAt : Timestamp;
    lastError : Text;
    createdAt : Timestamp;
    lastReportAt : Timestamp;
    reportedStatus : Text;
    reportedHostname : Text;
    reportedVersion : Text;
    history : [ReportHistoryEntry]; // public: the graph is part of the public status view
  };

  // Owner-only projection of an Installation. Returned by the owner-only
  // getInstallationReport query; includes reportToken so the signed-in owner
  // can build the report URL and cron command.
  public type InstallationReport = {
    id : Nat;
    reportToken : Text;
  };

  // Input for addInstallation.
  public type CreateInstallationInput = {
    name : Text;
    address : Text;
    statusEndpoint : Text;
    note : Text;
  };

  // Input for updateInstallation.
  public type UpdateInstallationInput = {
    id : Nat;
    name : Text;
    address : Text;
    statusEndpoint : Text;
    note : Text;
  };

  // Optional fields accepted in a device report body (all optional).
  public type ReportInput = {
    status : ?Text;
    hostname : ?Text;
    version : ?Text;
  };

};
