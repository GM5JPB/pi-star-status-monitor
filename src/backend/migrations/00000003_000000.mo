import Map "mo:core/Map";
import AccessControl "mo:caffeineai-authorization/access-control";

module {
  // Old record shape: polling-based, no report token or report fields.
  type OldInstallation = {
    id : Nat;
    name : Text;
    address : Text;
    statusEndpoint : Text;
    note : Text;
    online : Bool;
    lastSeenAt : Int;
    lastCheckedAt : Int;
    lastError : Text;
    createdAt : Int;
  };

  // New record shape: adds push-report token and reported detail fields.
  type NewInstallation = {
    id : Nat;
    name : Text;
    address : Text;
    statusEndpoint : Text;
    note : Text;
    online : Bool;
    lastSeenAt : Int;
    lastCheckedAt : Int;
    lastError : Text;
    createdAt : Int;
    reportToken : Text;
    lastReportAt : Int;
    reportedStatus : Text;
    reportedHostname : Text;
    reportedVersion : Text;
  };

  public type OldActor = {
    accessControlState : AccessControl.AccessControlState;
    installations : Map.Map<Nat, OldInstallation>;
    installationState : { var nextInstallationId : Nat };
  };

  public type NewActor = {
    accessControlState : AccessControl.AccessControlState;
    installations : Map.Map<Nat, NewInstallation>;
    installationState : { var nextInstallationId : Nat };
  };

  // Deterministic per-record token derived from the stable id, so the
  // migration stays pure and never traps.
  func tokenFor(id : Nat) : Text {
    "rpt-" # id.toText();
  };

  public func migration(old : OldActor) : NewActor {
    let installations = old.installations.map<Nat, OldInstallation, NewInstallation>(
      func(_, inst) {
        {
          inst with
          reportToken = tokenFor(inst.id);
          lastReportAt = 0;
          reportedStatus = "";
          reportedHostname = "";
          reportedVersion = "";
        };
      }
    );
    {
      accessControlState = old.accessControlState;
      installations;
      installationState = old.installationState;
    };
  };
};
