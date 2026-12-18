import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Text "mo:core/Text";
import Char "mo:core/Char";
import Nat32 "mo:core/Nat32";
import Random "mo:core/Random";
import Time "mo:core/Time";
import Types "../types/common";

module {
  public type Installation = Types.Installation;
  public type InstallationView = Types.InstallationView;
  public type InstallationReport = Types.InstallationReport;

  // Trimmed, validated input, or null when invalid.
  public func sanitize(name : Text, address : Text, statusEndpoint : Text, note : Text) : ?(Text, Text, Text, Text) {
    let n = name.trim(#predicate(Char.isWhitespace));
    let a = address.trim(#predicate(Char.isWhitespace));
    let e = statusEndpoint.trim(#predicate(Char.isWhitespace));
    let t = note.trim(#predicate(Char.isWhitespace));
    if (n == "" or not isValidAddress(a) or not isValidEndpoint(e)) {
      null;
    } else {
      ?(n, a, e, t);
    };
  };

  // Base address must be an absolute http(s) URL with a host.
  public func isValidAddress(address : Text) : Bool {
    let lower = address.toLower();
    let host : Text = if (lower.startsWith(#text "https://")) {
      address.stripStart(#text "https://") ?? "";
    } else if (lower.startsWith(#text "http://")) {
      address.stripStart(#text "http://") ?? "";
    } else {
      "";
    };
    if (host == "") { return false };
    if (host.contains(#predicate(Char.isWhitespace))) { return false };
    // A host must not be only a path/query fragment.
    if (host.startsWith(#char '/') or host.startsWith(#char '?')) { return false };
    true;
  };

  // Endpoint must be a path: non-empty, starts with '/', no scheme/host/space.
  public func isValidEndpoint(endpoint : Text) : Bool {
    if (endpoint == "") { return false };
    if (not endpoint.startsWith(#char '/')) { return false };
    if (endpoint.contains(#predicate(Char.isWhitespace))) { return false };
    if (endpoint.contains(#text "://")) { return false };
    true;
  };

  // Join a base address with an endpoint path using exactly one slash.
  public func requestUrl(address : Text, statusEndpoint : Text) : ?Text {
    if (not isValidAddress(address) or not isValidEndpoint(statusEndpoint)) {
      return null;
    };
    let base = address.trimEnd(#char '/');
    let path = if (statusEndpoint.startsWith(#char '/')) {
      statusEndpoint;
    } else {
      "/" # statusEndpoint;
    };
    ?(base # path);
  };

  // Generate an unguessable report token: 32 lowercase hex chars from raw_rand.
  public func newReportToken() : async Text {
    let blob = await Random.blob();
    let bytes = blob.toArray();
    var out = "";
    var i = 0;
    while (i < 16) {
      let b : Nat8 = if (i < bytes.size()) { bytes[i] } else { 0 : Nat8 };
      out := out # hexByte(b);
      i += 1;
    };
    out;
  };

  func hexByte(b : Nat8) : Text {
    let hi = b / 16;
    let lo = b % 16;
    hexDigit(hi) # hexDigit(lo);
  };

  func hexDigit(n : Nat8) : Text {
    if (n < 10) {
      n.toNat().toText();
    } else {
      let letters = ["a", "b", "c", "d", "e", "f"];
      letters[n.toNat() - 10];
    };
  };

  // Derive online from the last report time and the stale threshold.
  public func isOnline(lastReportAt : Types.Timestamp, now : Types.Timestamp) : Bool {
    lastReportAt > 0 and (now - lastReportAt) <= Types.staleThreshold;
  };

  // Return the record with its online flag recomputed for `now`.
  public func withDerivedOnline(inst : Installation, now : Types.Timestamp) : Installation {
    { inst with online = isOnline(inst.lastReportAt, now) };
  };

  // Public, owner-safe projection: drops reportToken so signed-out visitors
  // never receive the report URL / cron command.
  public func toView(inst : Installation) : InstallationView {
    {
      id = inst.id;
      name = inst.name;
      address = inst.address;
      statusEndpoint = inst.statusEndpoint;
      note = inst.note;
      online = inst.online;
      lastSeenAt = inst.lastSeenAt;
      lastCheckedAt = inst.lastCheckedAt;
      lastError = inst.lastError;
      createdAt = inst.createdAt;
      lastReportAt = inst.lastReportAt;
      reportedStatus = inst.reportedStatus;
      reportedHostname = inst.reportedHostname;
      reportedVersion = inst.reportedVersion;
      history = inst.history;
    };
  };

  // Owner-only projection: exposes the report token for the signed-in owner.
  public func toReport(inst : Installation) : InstallationReport {
    { id = inst.id; reportToken = inst.reportToken };
  };

  // Public status list for every caller: derived online + owner-safe view.
  public func list(installations : Map.Map<Nat, Installation>, now : Types.Timestamp) : [InstallationView] {
    installations.values()
      .map(func(inst) = toView(withDerivedOnline(inst, now)))
      .toArray();
  };

  // Owner-only: the report token for one installation, or null when unknown.
  public func getReport(installations : Map.Map<Nat, Installation>, id : Nat) : ?InstallationReport {
    switch (installations.get(id)) {
      case (?inst) { ?toReport(inst) };
      case null { null };
    };
  };

  public func get(installations : Map.Map<Nat, Installation>, id : Nat) : ?Installation {
    installations.get(id);
  };

  public func add(
    installations : Map.Map<Nat, Installation>,
    state : { var nextInstallationId : Nat },
    name : Text,
    address : Text,
    statusEndpoint : Text,
    note : Text,
  ) : async ?Installation {
    let ?(n, a, e, t) = sanitize(name, address, statusEndpoint, note) else return null;
    let id = state.nextInstallationId;
    state.nextInstallationId := id + 1;
    let token = await newReportToken();
    let now = Time.now();
    let inst : Installation = {
      id;
      name = n;
      address = a;
      statusEndpoint = e;
      note = t;
      online = false;
      lastSeenAt = 0;
      lastCheckedAt = 0;
      lastError = "";
      createdAt = now;
      reportToken = token;
      lastReportAt = 0;
      reportedStatus = "";
      reportedHostname = "";
      reportedVersion = "";
      history = [];
    };
    installations.add(id, inst);
    ?inst;
  };

  public func update(
    installations : Map.Map<Nat, Installation>,
    id : Nat,
    name : Text,
    address : Text,
    statusEndpoint : Text,
    note : Text,
  ) : ?Installation {
    let ?existing = installations.get(id) else return null;
    let ?(n, a, e, t) = sanitize(name, address, statusEndpoint, note) else return null;
    let updated : Installation = {
      existing with
      name = n;
      address = a;
      statusEndpoint = e;
      note = t;
    };
    installations.add(id, updated);
    ?updated;
  };

  public func remove(installations : Map.Map<Nat, Installation>, id : Nat) : Bool {
    if (installations.containsKey(id)) {
      installations.remove(id);
      true;
    } else {
      false;
    };
  };

  // Apply a device report to the record owning `token`. Returns the updated
  // record, or null when the token is unknown. Never traps. Unauthenticated:
  // the token is the only credential.
  public func applyReport(
    installations : Map.Map<Nat, Installation>,
    token : Text,
    input : Types.ReportInput,
    now : Types.Timestamp,
  ) : ?Installation {
    if (token == "") { return null };
    let found = installations.values().find(func(inst) = inst.reportToken == token);
    let ?inst = found else return null;
    let entry : Types.ReportHistoryEntry = { at = now; online = true };
    let history = pruneHistory(inst.history.concat([entry]), now);
    let updated : Installation = {
      inst with
      online = true;
      lastReportAt = now;
      lastSeenAt = now;
      lastCheckedAt = now;
      lastError = "";
      reportedStatus = input.status ?? inst.reportedStatus;
      reportedHostname = input.hostname ?? inst.reportedHostname;
      reportedVersion = input.version ?? inst.reportedVersion;
      history;
    };
    installations.add(inst.id, updated);
    ?updated;
  };

  // Bound a history list to the graph window: drop entries older than
  // `now - historyWindow`, then keep only the newest `maxHistoryEntries`.
  // Entries are stored oldest-first.
  func pruneHistory(entries : [Types.ReportHistoryEntry], now : Types.Timestamp) : [Types.ReportHistoryEntry] {
    let cutoff = now - Types.historyWindow;
    let recent = entries.filter(func(e) = e.at >= cutoff);
    let n = recent.size();
    if (n <= Types.maxHistoryEntries) {
      recent;
    } else {
      // Keep the newest `maxHistoryEntries` (negative index counts from the end).
      recent.sliceToArray(-(Types.maxHistoryEntries.toInt()), n.toInt());
    };
  };
};
