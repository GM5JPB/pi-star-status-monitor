import Map "mo:core/Map";
import AccessControl "mo:caffeineai-authorization/access-control";

module {
  type Installation = {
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

  public type OldActor = {};
  public type NewActor = {
    accessControlState : AccessControl.AccessControlState;
    installations : Map.Map<Nat, Installation>;
    installationState : { var nextInstallationId : Nat };
  };

  public func migration(_ : OldActor) : NewActor {
    {
      accessControlState = AccessControl.initState();
      installations = Map.empty();
      installationState = { var nextInstallationId = 0 };
    };
  };
};
