import Map "mo:core/Map";
import Time "mo:core/Time";
import Runtime "mo:core/Runtime";
import Principal "mo:core/Principal";
import AccessControl "mo:caffeineai-authorization/access-control";
import Types "../types/common";
import InstallationsLib "../lib/installations";

mixin (
  installations : Map.Map<Nat, Types.Installation>,
  state : { var nextInstallationId : Nat },
  accessControlState : AccessControl.AccessControlState,
) {
  // The owner is the authorization admin role. A caller that never registered
  // (anonymous, or a signed-in principal that never initialized access control)
  // is not the owner and must never trap here.
  func isOwner(caller : Principal) : Bool {
    if (caller.isAnonymous()) { return false };
    switch (accessControlState.userRoles.get(caller)) {
      case (?#admin) { true };
      case _ { false };
    };
  };

  func requireOwner(caller : Principal) {
    if (not isOwner(caller)) {
      Runtime.trap(Types.notOwnerMessage);
    };
  };

  // Public: whether the caller is the owner/admin. Never traps.
  public query ({ caller }) func isCallerOwner() : async Bool {
    isOwner(caller);
  };

  // Public status list for every caller; returns InstallationView (no token).
  public query func listInstallations() : async [Types.InstallationView] {
    InstallationsLib.list(installations, Time.now());
  };

  // Owner-only: the report token for one installation, or null when unknown.
  public query ({ caller }) func getInstallationReport(id : Nat) : async ?Types.InstallationReport {
    requireOwner(caller);
    InstallationsLib.getReport(installations, id);
  };

  public shared ({ caller }) func addInstallation(name : Text, address : Text, statusEndpoint : Text, note : Text) : async Types.Installation {
    requireOwner(caller);
    switch (await InstallationsLib.add(installations, state, name, address, statusEndpoint, note)) {
      case (?inst) { inst };
      case null { Runtime.trap("Invalid installation input") };
    };
  };

  public shared ({ caller }) func updateInstallation(id : Nat, name : Text, address : Text, statusEndpoint : Text, note : Text) : async ?Types.Installation {
    requireOwner(caller);
    InstallationsLib.update(installations, id, name, address, statusEndpoint, note);
  };

  public shared ({ caller }) func removeInstallation(id : Nat) : async Bool {
    requireOwner(caller);
    InstallationsLib.remove(installations, id);
  };

  // Stale threshold in nanoseconds, so the UI can explain the online window.
  public query func getStaleThreshold() : async Types.Timestamp {
    Types.staleThreshold;
  };
};
