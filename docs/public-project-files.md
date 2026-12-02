# Optional public project downloads

Super admins can enable **Allow project file downloads** before creating a new public project link. It is off by default and does not modify existing links.

The server snapshots only uploaded files directly linked to that project in the same organization, excluding archived files. It pins the latest stored version at creation time. Company-wide files, campaign-only files, external URLs and future uploads are not automatically included.

The visitor downloads through the public link's file endpoint. Each request checks the token's expiry/revocation, membership in the file snapshot, active asset and exact stored version before issuing a private storage URL valid for 60 seconds. Revocation prevents new download grants; a previously issued storage URL may remain usable for up to 60 seconds. Downloaded copies cannot be recalled.

Apply `supabase/migrations/20261202120000_project_public_files.sql` before deploying. Database tests cover default exclusion, opt-in selection, version pinning and revocation. Route tests cover unrelated assets, missing opt-in, revoked links and archived/deleted assets.
