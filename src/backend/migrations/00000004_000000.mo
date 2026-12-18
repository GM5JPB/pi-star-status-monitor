import Map "mo:core/Map";
import AccessControl "mo:caffeineai-authorization/access-control";

module {
  // Old record shape: push-report fields, no uptime history.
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
  };

  // New record shape: adds the bounded 24h report history.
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

  public func migration(old : OldActor) : NewActor {
    let installations = old.installations.map<Nat, OldInstallation, NewInstallation>(
      func(_, inst) {
        {
          inst with
          history = [];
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
