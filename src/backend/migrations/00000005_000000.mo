import Map "mo:core/Map";
import AccessControl "mo:caffeineai-authorization/access-control";

module {
  // Old record shape: push-report fields + uptime history, no alert state.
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
    reportToken : Text;
    lastReportAt : Int;
    reportedStatus : Text;
    reportedHostname : Text;
    reportedVersion : Text;
    history : [{ at : Int; online : Bool }];
  };

  // New record shape: adds per-episode alert state.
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
    history : [{ at : Int; online : Bool }];
    alertedAt : Int;
  };

  type AlertSettings = {
    recipientEmail : Text;
    enabled : Bool;
    updatedAt : Int;
  };

  type AlertHistoryEntry = {
    id : Nat;
    installationId : Nat;
    installationName : Text;
    offlineSince : Int;
    alertedAt : Int;
    recipient : Text;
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
    alertSettings : { var settings : AlertSettings };
    alertHistory : { var entries : [AlertHistoryEntry] };
    alertState : { var nextAlertId : Nat };
  };

  public func migration(old : OldActor) : NewActor {
    let installations = old.installations.map<Nat, OldInstallation, NewInstallation>(
      func(_, inst) {
        {
          inst with
          alertedAt = 0;
        };
      }
    );
    {
      accessControlState = old.accessControlState;
      installations;
      installationState = old.installationState;
      alertSettings = {
        var settings = { recipientEmail = ""; enabled = false; updatedAt = 0 };
      };
      alertHistory = { var entries = [] };
      alertState = { var nextAlertId = 0 };
    };
  };
};
