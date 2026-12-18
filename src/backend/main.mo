import Map "mo:core/Map";
import Nat "mo:core/Nat";
import AccessControl "mo:caffeineai-authorization/access-control";
import MixinAuthorization "mo:caffeineai-authorization/MixinAuthorization";
import Expose "mo:caffeineai-oql/Expose";
import MapEntity "mo:caffeineai-oql/MapEntity";
import Entity "mo:caffeineai-oql/Entity";
import NatValue "mo:caffeineai-oql/NatValue";
import TextValue "mo:caffeineai-oql/TextValue";
import BoolValue "mo:caffeineai-oql/BoolValue";
import IntValue "mo:caffeineai-oql/IntValue";
import Types "types/common";
import InstallationsApi "mixins/installations-api";
import ReportHttp "mixins/report-http";
import ApiDocMixin "mixins/api-doc";

actor {
  let accessControlState : AccessControl.AccessControlState;
  let installations : Map.Map<Nat, Types.Installation>;
  let installationState : { var nextInstallationId : Nat };

  include MixinAuthorization(accessControlState, null);
  include InstallationsApi(installations, installationState, accessControlState);
  include ReportHttp(installations);
  include ApiDocMixin();
  include Expose({
    entities = [
      installations.toEntityManual("installation", "Installation", "id")
        .sample({
          id = 0;
          name = "";
          address = "";
          statusEndpoint = "/api/status";
          note = "";
          online = false;
          lastSeenAt = 0;
          lastCheckedAt = 0;
          lastError = "";
          createdAt = 0;
          reportToken = "";
          lastReportAt = 0;
          reportedStatus = "";
          reportedHostname = "";
          reportedVersion = "";
          history = [];
        })
        .payload("id", func(i) = i.id)
        .payload("name", func(i) = i.name)
        .payload("address", func(i) = i.address)
        .payload("statusEndpoint", func(i) = i.statusEndpoint)
        .payload("note", func(i) = i.note)
        .payload("online", func(i) = i.online)
        .payload("lastSeenAt", func(i) = i.lastSeenAt)
        .payload("lastCheckedAt", func(i) = i.lastCheckedAt)
        .payload("lastError", func(i) = i.lastError)
        .payload("createdAt", func(i) = i.createdAt)
        .payload("reportToken", func(i) = i.reportToken)
        .payload("lastReportAt", func(i) = i.lastReportAt)
        .payload("reportedStatus", func(i) = i.reportedStatus)
        .payload("reportedHostname", func(i) = i.reportedHostname)
        .payload("reportedVersion", func(i) = i.reportedVersion)
        .controllerOnly()
        .build(),
    ];
  });
};
