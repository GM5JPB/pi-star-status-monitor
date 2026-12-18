import Map "mo:core/Map";
import AccessControl "mo:caffeineai-authorization/access-control";

module {
  // Old record shape: address-only polling, no status endpoint.
  type OldInstallation = {
    id : Nat;
    name : Text;
    address : Text;
    note : Text;
    online : Bool;
    lastSeenAt : Int;
    lastCheckedAt : Int;
    lastError : Text;
    createdAt : Int;
  };

  // New record shape: adds the configurable status endpoint path.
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
  };

  // Default endpoint applied to records migrated from the address-only shape.
  let defaultStatusEndpoint : Text = "/api/status";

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
          statusEndpoint = defaultStatusEndpoint;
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
