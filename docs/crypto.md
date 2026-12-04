# Encryption

End-to-end encryption was dropped. Group content will be encrypted server-side with a per-group KMS data key, so the service can decrypt it.

The reason: Lontrama must be able to act on reports and court orders, so it can't be used to coordinate organized crime (`.claude/rules/project-decisions.md`).

The KMS design is planned as separate work. It is not written or built yet. It is tracked in the Jira cards "Per-group encryption with KMS" and "Audited access to group content", the latter covering who can decrypt and how access is audited.
