import Map "mo:core/Map";
import AccessControl "mo:caffeineai-authorization/access-control";

module {
  // Old installation shape: includes the per-episode alert state field.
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
    alertedAt : Int;
  };

  // New installation shape: alert state removed.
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

  type AlertSettings = {
    recipientEmail : Text;
    enabled : Bool;
    updatedAt : Int;
    smtpHost : Text;
    smtpPort : Nat;
    smtpUsername : Text;
    smtpPassword : Text;
    fromAddress : Text;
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
    alertSettings : { var settings : AlertSettings };
    alertHistory : { var entries : [AlertHistoryEntry] };
    alertState : { var nextAlertId : Nat };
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
          reportToken = inst.reportToken;
          lastReportAt = inst.lastReportAt;
          reportedStatus = inst.reportedStatus;
          reportedHostname = inst.reportedHostname;
          reportedVersion = inst.reportedVersion;
          history = inst.history;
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
