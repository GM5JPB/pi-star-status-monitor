import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface Cell {
    value: Value;
    name: string;
}
export type Error_ = {
    __kind__: "FrontendOriginsNotConfigured";
    FrontendOriginsNotConfigured: null;
} | {
    __kind__: "MixedSsoSources";
    MixedSsoSources: {
        otherKeys: Array<string>;
        ssoKeys: Array<string>;
    };
} | {
    __kind__: "Stale";
    Stale: {
        ageNs: bigint;
    };
} | {
    __kind__: "MalformedCandid";
    MalformedCandid: null;
} | {
    __kind__: "AmbiguousAttribute";
    AmbiguousAttribute: {
        field: string;
        sources: Array<string>;
    };
} | {
    __kind__: "NoAttributes";
    NoAttributes: null;
} | {
    __kind__: "UnknownNonce";
    UnknownNonce: null;
} | {
    __kind__: "UntrustedSsoSource";
    UntrustedSsoSource: {
        domain: string;
    };
} | {
    __kind__: "MissingField";
    MissingField: string;
} | {
    __kind__: "FrontendOriginMismatch";
    FrontendOriginMismatch: {
        got: string;
        expected: Array<string>;
    };
};
export type HeaderField = [string, string];
export interface Installation {
    id: bigint;
    reportedHostname: string;
    statusEndpoint: string;
    reportedStatus: string;
    lastSeenAt: Timestamp;
    lastReportAt: Timestamp;
    name: string;
    note: string;
    createdAt: Timestamp;
    history: Array<ReportHistoryEntry>;
    reportedVersion: string;
    address: string;
    lastCheckedAt: Timestamp;
    lastError: string;
    reportToken: string;
    online: boolean;
}
export interface InstallationReport {
    id: bigint;
    reportToken: string;
}
export interface InstallationView {
    id: bigint;
    reportedHostname: string;
    statusEndpoint: string;
    reportedStatus: string;
    lastSeenAt: Timestamp;
    lastReportAt: Timestamp;
    name: string;
    note: string;
    createdAt: Timestamp;
    history: Array<ReportHistoryEntry>;
    reportedVersion: string;
    address: string;
    lastCheckedAt: Timestamp;
    lastError: string;
    online: boolean;
}
export interface ReportHistoryEntry {
    at: Timestamp;
    online: boolean;
}
export interface Request {
    url: string;
    method: string;
    body: Uint8Array;
    headers: Array<HeaderField>;
    certificate_version?: number;
}
export interface Response {
    body: Uint8Array;
    headers: Array<HeaderField>;
    upgrade?: boolean;
    streaming_strategy?: StreamingStrategy;
    status_code: number;
}
export interface Result {
    hasMore: boolean;
    rows: Array<Array<Cell>>;
}
export type Result__1 = {
    __kind__: "ok";
    ok: null;
} | {
    __kind__: "err";
    err: Error_;
};
export interface StreamingCallbackHttpResponse {
    token?: StreamingCallbackToken;
    body: Uint8Array;
}
export interface StreamingCallbackToken {
    key: string;
    sha256?: Uint8Array;
    index: bigint;
    content_encoding: string;
}
export type StreamingStrategy = {
    __kind__: "Callback";
    Callback: {
        token: StreamingCallbackToken;
        callback: [Principal, string];
    };
};
export type Timestamp = bigint;
export type Value = {
    __kind__: "int";
    int: bigint;
} | {
    __kind__: "nat";
    nat: bigint;
} | {
    __kind__: "float";
    float: number;
} | {
    __kind__: "bool";
    bool: boolean;
} | {
    __kind__: "null";
    null: null;
} | {
    __kind__: "text";
    text: string;
};
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    addInstallation(name: string, address: string, statusEndpoint: string, note: string): Promise<Installation>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    execute(qJson: string): Promise<Result>;
    getApiDoc(): Promise<string>;
    getCallerUserRole(): Promise<UserRole>;
    getInstallationReport(id: bigint): Promise<InstallationReport | null>;
    getStaleThreshold(): Promise<Timestamp>;
    http_request(req: Request): Promise<Response>;
    http_request_update(req: Request): Promise<Response>;
    isCallerAdmin(): Promise<boolean>;
    isCallerOwner(): Promise<boolean>;
    listInstallations(): Promise<Array<InstallationView>>;
    removeInstallation(id: bigint): Promise<boolean>;
    schema(): Promise<string>;
    updateInstallation(id: bigint, name: string, address: string, statusEndpoint: string, note: string): Promise<Installation | null>;
}
