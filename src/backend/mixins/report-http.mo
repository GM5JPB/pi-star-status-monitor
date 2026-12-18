import Map "mo:core/Map";
import Text "mo:core/Text";
import Char "mo:core/Char";
import Time "mo:core/Time";
import Http "mo:caffeineai-http-endpoints/Http";
import Jayson "mo:jayson";
import Json "mo:jayson/Json";
import TextJson "mo:jayson/TextJson";
import Types "../types/common";
import InstallationsLib "../lib/installations";

// Inbound push-report HTTP handler. Routes GET/POST /report/<token> (also
// tolerating a leading "/api" prefix, a trailing slash, and a ?token=<token>
// query fallback). A valid token records a report; the optional JSON body
// ({status, hostname, version}) is stored when present and ignored when
// malformed.
mixin (installations : Map.Map<Nat, Types.Installation>) {
  // True when `t` is a plausible report token: non-empty, no slash, no
  // whitespace. Keeps the handler from treating arbitrary paths as tokens.
  func isToken(t : Text) : Bool {
    t != ""
    and not t.contains(#char '/')
    and not t.contains(#predicate(Char.isWhitespace));
  };

  // Extract the token from a "/report/<token>" path (optionally "/api/report/
  // <token>" and/or a trailing slash), or null when the path does not match.
  func tokenFromPath(path : Text) : ?Text {
    let p = if (path.startsWith(#text "/api/")) {
      path.stripStart(#text "/api") ?? path;
    } else {
      path;
    };
    let ?rest = p.stripStart(#text "/report/") else return null;
    let token = rest.trimEnd(#char '/');
    if (isToken(token)) { ?token } else { null };
  };

  // Extract the token from a "?token=<token>" (or "&token=") query parameter.
  func tokenFromQuery(url : Text) : ?Text {
    let parts = url.split(#char '?');
    ignore parts.next();
    let ?qs = parts.next() else return null;
    for (pair in qs.split(#char '&')) {
      let ?rest = pair.stripStart(#text "token=") else continue;
      let token = rest.trimEnd(#char '/');
      if (isToken(token)) { return ?token };
    };
    null;
  };

  func resolveToken(req : Http.Request) : ?Text {
    switch (tokenFromPath(Http.path(req.url))) {
      case (?t) { ?t };
      case null { tokenFromQuery(req.url) };
    };
  };

  // Parse the optional JSON report body. Any malformed or absent body yields
  // all-null fields so the report is still recorded.
  func parseBody(req : Http.Request) : Types.ReportInput {
    let empty : Types.ReportInput = { status = null; hostname = null; version = null };
    let ?text = req.body.decodeUtf8() else return empty;
    let ?json = Json.parse(text) else return empty;
    let ?fields = Jayson.decodeRecord(json) else return empty;
    {
      status = fields.decodeField<Text>("status");
      hostname = fields.decodeField<Text>("hostname");
      version = fields.decodeField<Text>("version");
    };
  };

  // Record a report for `token`. Shared by the query and update paths.
  func record(token : Text, input : Types.ReportInput) : Http.Response {
    switch (InstallationsLib.applyReport(installations, token, input, Time.now())) {
      case (?_) { Http.text(200, "ok") };
      case null { Http.notFound() };
    };
  };

  // Query path: a GET with a valid token records the report directly (a plain
  // `curl <url>` works); a POST is upgraded so the gateway re-issues it as an
  // update. Unknown tokens get 404; other methods get 405.
  public query func http_request(req : Http.Request) : async Http.Response {
    switch (resolveToken(req)) {
      case null { Http.notFound() };
      case (?token) {
        if (req.method == "POST") {
          Http.upgrade();
        } else if (req.method == "GET") {
          record(token, parseBody(req));
        } else {
          Http.methodNotAllowed();
        };
      };
    };
  };

  // Update path: records the report for a POST (or GET) with a valid token.
  public func http_request_update(req : Http.Request) : async Http.Response {
    switch (resolveToken(req)) {
      case null { Http.notFound() };
      case (?token) {
        if (req.method == "POST" or req.method == "GET") {
          record(token, parseBody(req));
        } else {
          Http.methodNotAllowed();
        };
      };
    };
  };
};
