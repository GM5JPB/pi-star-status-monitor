import Map "mo:core/Map";
import AccessControl "mo:caffeineai-authorization/access-control";

module {
  // Old alert settings shape: recipient + enabled + updatedAt + SMTP fields.
  type OldAlertSettings = {
    recipientEmail : Text;
    enabled : Bool;
    updatedAt : Int;
    smtpHost : Text;
    smtpPort : Nat;
    smtpUsername : Text;
    smtpPassword : Text;
  };

  // New alert settings shape: adds fromAddress. Existing records get an empty
  // fromAddress, so the platform sender is used until the owner sets one.
  type NewAlertSettings = {
    recipientEmail : Text;
    enabled : Bool;
    updatedAt : Int;
    smtpHost : Text;
    smtpPort : Nat;
    smtpUsername : Text;
    smtpPassword : Text;
    fromAddress : Text;
  };

  type Installation = {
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
    installations : Map.Map<Nat, Installation>;
    installationState : { var nextInstallationId : Nat };
    alertSettings : { var settings : OldAlertSettings };
    alertHistory : { var entries : [AlertHistoryEntry] };
    alertState : { var nextAlertId : Nat };
  };

  public type NewActor = {
    accessControlState : AccessControl.AccessControlState;
    installations : Map.Map<Nat, Installation>;
    installationState : { var nextInstallationId : Nat };
    alertSettings : { var settings : NewAlertSettings };
    alertHistory : { var entries : [AlertHistoryEntry] };
    alertState : { var nextAlertId : Nat };
  };

  public func migration(old : OldActor) : NewActor {
    let oldSettings = old.alertSettings.settings;
    {
      accessControlState = old.accessControlState;
      installations = old.installations;
      installationState = old.installationState;
      alertSettings = {
        var settings = {
          recipientEmail = oldSettings.recipientEmail;
          enabled = oldSettings.enabled;
          updatedAt = oldSettings.updatedAt;
          smtpHost = oldSettings.smtpHost;
          smtpPort = oldSettings.smtpPort;
          smtpUsername = oldSettings.smtpUsername;
          smtpPassword = oldSettings.smtpPassword;
          fromAddress = "";
        };
      };
      alertHistory = old.alertHistory;
      alertState = old.alertState;
    };
  };
};
